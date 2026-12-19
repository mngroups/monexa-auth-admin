import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Jar = { name: string; value: string }[];
const jar = (cookies: Jar = []) => ({
  getAll: () => cookies,
  set: (c: { name: string; value: string }) => cookies.push(c),
});

const next = vi.fn((init?: unknown) => ({
  kind: "next",
  init,
  headers: new Headers(),
  cookies: jar(),
}));
Object.assign(NextResponse, { next });
vi.mocked(NextResponse.redirect).mockImplementation(
  (url) => ({ kind: "redirect", url, headers: new Headers(), cookies: jar() }) as never
);

const refreshInProxy = vi.fn();
const expiredSessionResponse = vi.fn();
vi.mock("@mono/auth/proxy", () => ({ refreshInProxy, expiredSessionResponse }));

const { proxy } = await import("../proxy");

function request(pathname: string, cookies: Record<string, string> = {}) {
  return {
    nextUrl: new URL(`http://localhost${pathname}`),
    url: `http://localhost${pathname}`,
    headers: new Headers(),
    cookies: { get: (name: string) => (cookies[name] ? { value: cookies[name] } : undefined) },
  } as never;
}

const csp = (res: unknown) => (res as { headers: Headers }).headers.get("content-security-policy");

describe("proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    refreshInProxy.mockResolvedValue({ status: "fresh" });
  });

  it("sends a signed-out visitor from / to /login", async () => {
    await proxy(request("/"));
    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL("http://localhost/login"));
  });

  it("sends a signed-in user away from /login", async () => {
    await proxy(request("/login", { admin_refresh_token: "r" }));
    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL("http://localhost/"));
  });

  it("passes the pathname on to the layouts", async () => {
    await proxy(request("/example", { admin_access_token: "a" }));
    const init = next.mock.calls.at(-1)?.[0] as { request: { headers: Headers } };
    expect(init.request.headers.get("x-pathname")).toBe("/example");
    expect(NextResponse.redirect).not.toHaveBeenCalled();
  });

  it("lets a signed-out visitor reach /login", async () => {
    await proxy(request("/login"));
    expect(NextResponse.redirect).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalled();
  });

  it.each(["/auth/start", "/auth/callback"])(
    "lets %s through both signed in and signed out, without refreshing",
    async (path) => {
      const out = await proxy(request(path));
      const signedIn = await proxy(request(path, { admin_refresh_token: "r" }));
      expect(NextResponse.redirect).not.toHaveBeenCalled();
      expect(refreshInProxy).not.toHaveBeenCalled();
      expect(csp(out)).toContain("form-action 'self'");
      expect(csp(signedIn)).toContain("form-action 'self'");
    }
  );

  describe("session refresh", () => {
    it("refreshes before rendering and forwards the new cookies", async () => {
      refreshInProxy.mockImplementation(async ({ response }) => {
        response.cookies.set({ name: "admin_access_token", value: "new" });
        return { status: "refreshed" };
      });
      const res = (await proxy(request("/example", { admin_refresh_token: "r" }))) as unknown as {
        cookies: { getAll(): Jar };
      };
      expect(refreshInProxy).toHaveBeenCalledWith(
        expect.objectContaining({
          cookieNames: {
            accessToken: "admin_access_token",
            refreshToken: "admin_refresh_token",
            extra: ["admin_username"],
          },
        })
      );
      expect(res.cookies.getAll()).toContainEqual({ name: "admin_access_token", value: "new" });
      expect(NextResponse.redirect).not.toHaveBeenCalled();
    });

    it("answers an expired session by request kind, with the CSP", async () => {
      refreshInProxy.mockResolvedValue({ status: "expired" });
      const answer = { kind: "answer", headers: new Headers() };
      expiredSessionResponse.mockReturnValue(answer);
      const req = request("/example/1", { admin_refresh_token: "r" });
      const res = await proxy(req);
      // `refreshed` is the response refreshInProxy wrote the cleared cookies to.
      const refreshed = refreshInProxy.mock.calls[0]?.[0].response;
      expect(expiredSessionResponse).toHaveBeenCalledWith({ request: req, refreshed });
      expect(res).toBe(answer);
      expect(csp(res)).toContain("form-action");
    });

    it("lets a Server Action run on when the session expired, so it ends the session itself", async () => {
      refreshInProxy.mockImplementation(async ({ response }) => {
        response.cookies.set({ name: "admin_refresh_token", value: "" });
        return { status: "expired" };
      });
      expiredSessionResponse.mockReturnValue(null);
      const res = (await proxy(request("/example"))) as unknown as {
        kind: string;
        cookies: { getAll(): Jar };
      };
      expect(res.kind).toBe("next");
      expect(res.cookies.getAll()).toContainEqual({ name: "admin_refresh_token", value: "" });
      expect(NextResponse.redirect).not.toHaveBeenCalled();
    });

    it("lets /login render when expired", async () => {
      refreshInProxy.mockResolvedValue({ status: "expired" });
      await proxy(request("/login"));
      expect(expiredSessionResponse).not.toHaveBeenCalled();
      expect(NextResponse.redirect).not.toHaveBeenCalled();
    });

    it("keeps the session on a transient refresh error", async () => {
      refreshInProxy.mockResolvedValue({ status: "error" });
      await proxy(request("/example", { admin_refresh_token: "r" }));
      expect(NextResponse.redirect).not.toHaveBeenCalled();
    });

    it.each(["/logout", "/auth/start", "/auth/callback"])("never refreshes on %s", async (path) => {
      await proxy(request(path, { admin_refresh_token: "r" }));
      expect(refreshInProxy).not.toHaveBeenCalled();
    });
  });

  describe("content security policy", () => {
    it("keeps forms on this origin in credentials mode", async () => {
      expect(csp(await proxy(request("/example", { admin_access_token: "a" })))).toBe(
        "frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'"
      );
    });

    it("lets sso form redirects reach the auth portal (logout → /login → /auth/start → portal)", async () => {
      vi.stubEnv("AUTH_MODE", "sso");
      vi.stubEnv("AUTH_PORTAL_URL", "http://localhost:9000/");
      expect(csp(await proxy(request("/logout")))).toContain(
        "form-action 'self' http://localhost:9000;"
      );
      // Redirects carry it too.
      expect(csp(await proxy(request("/")))).toContain("form-action 'self' http://localhost:9000;");
    });

    it("ignores a portal URL that isn't a valid URL", async () => {
      vi.stubEnv("AUTH_MODE", "sso");
      vi.stubEnv("AUTH_PORTAL_URL", "not a url");
      expect(csp(await proxy(request("/logout")))).toContain("form-action 'self';");
    });
  });
});

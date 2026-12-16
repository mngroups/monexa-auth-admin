import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));
vi.mock("@/lib/app-config", () => ({ getAuthPortalUrl: () => "https://auth.example.id" }));
const postLogo = vi.fn();
vi.mock("@/features/branding/actions/upload-logo", () => ({ postLogo }));

const actions = await import("../orgs.actions");
const { listOrgsAction } = actions;

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });

const org = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "acme",
  name: "Acme",
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  logo: null,
};

describe("listOrgsAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists organizations with paging and search", async () => {
    apiClient.mockResolvedValue({
      success: true,
      message: "ok",
      code: 200,
      data: { items: [org], page: 1, pageSize: 100, total: 1 },
    });
    const res = await listOrgsAction({ page: 1, pageSize: 100, q: "ac" });
    expect(res).toMatchObject({
      ok: true,
      data: { items: [{ id: "11111111-1111-4111-8111-111111111111" }] },
    });
    const [path, init] = apiClient.mock.calls[0] as [string, Record<string, unknown>];
    expect(path).toBe("/api/admin/platform/orgs");
    expect(init).toMatchObject({ method: "GET", params: { page: 1, pageSize: 100, q: "ac" } });
  });

  it("wraps failures", async () => {
    apiClient.mockResolvedValue({ success: false, message: "Gagal", code: 500 });
    const res = await listOrgsAction({ page: 1, pageSize: 10 });
    expect(res).toMatchObject({ ok: false, error: { message: "Gagal" } });
  });
});

describe("listOrgsAction logo url", () => {
  beforeEach(() => vi.clearAllMocks());

  it("builds the public logo url server-side, or null without a logo", async () => {
    apiClient.mockResolvedValue(
      ok({
        items: [
          {
            ...org,
            logo: { etag: "e 1", updatedAt: "t" },
            logoDark: { etag: "d1", updatedAt: "t" },
          },
          { ...org, id: "o2", slug: "beta", logo: null },
        ],
        page: 1,
        pageSize: 10,
        total: 2,
      })
    );
    const res = await listOrgsAction({ page: 1, pageSize: 10 });
    expect(res).toMatchObject({
      ok: true,
      data: {
        items: [
          {
            logoUrl: "https://auth.example.id/branding/orgs/acme/logo?v=e%201",
            logoDarkUrl: "https://auth.example.id/branding/orgs/acme/logo?variant=dark&v=d1",
          },
          { logoUrl: null, logoDarkUrl: null },
        ],
      },
    });
  });
});

describe("org mutations", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates an org", async () => {
    apiClient.mockResolvedValue(ok(org));
    const res = await actions.createOrgAction({ slug: "acme", name: "Acme" });
    expect(res).toMatchObject({ ok: true, data: { id: "11111111-1111-4111-8111-111111111111" } });
    const [path, init] = apiClient.mock.calls[0];
    expect(path).toBe("/api/admin/platform/orgs");
    expect(init).toMatchObject({
      method: "POST",
      body: JSON.stringify({ slug: "acme", name: "Acme" }),
    });
  });

  it("surfaces a duplicate-slug conflict message", async () => {
    apiClient.mockResolvedValue({ success: false, message: "Slug sudah dipakai", code: 409 });
    expect(await actions.createOrgAction({ slug: "acme", name: "Acme" })).toMatchObject({
      ok: false,
      error: { message: "Slug sudah dipakai" },
    });
  });

  it("updates an org", async () => {
    apiClient.mockResolvedValue(ok(org));
    await actions.updateOrgAction("11111111-1111-4111-8111-111111111111", { name: "Baru" });
    const [path, init] = apiClient.mock.calls[0];
    expect(path).toBe("/api/admin/platform/orgs/11111111-1111-4111-8111-111111111111");
    expect(init).toMatchObject({ method: "PATCH", body: JSON.stringify({ name: "Baru" }) });
  });

  it("activates and deactivates", async () => {
    apiClient.mockResolvedValue(ok(org));
    await actions.setOrgActiveAction("11111111-1111-4111-8111-111111111111", true);
    await actions.setOrgActiveAction("11111111-1111-4111-8111-111111111111", false);
    expect(apiClient.mock.calls[0][0]).toBe(
      "/api/admin/platform/orgs/11111111-1111-4111-8111-111111111111/activate"
    );
    expect(apiClient.mock.calls[1][0]).toBe(
      "/api/admin/platform/orgs/11111111-1111-4111-8111-111111111111/deactivate"
    );
    expect(apiClient.mock.calls[1][1]).toMatchObject({ method: "POST" });
  });

  it("rejects an empty id", async () => {
    expect(await actions.setOrgActiveAction("", true)).toMatchObject({ ok: false });
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("lists an org's apps", async () => {
    const app = {
      appId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      clientId: "c",
      name: "Billing",
      isActive: true,
      enabled: false,
    };
    apiClient.mockResolvedValue(ok([app]));
    const res = await actions.listOrgAppsAction("11111111-1111-4111-8111-111111111111");
    expect(res).toEqual({ ok: true, data: [app] });
    expect(apiClient.mock.calls[0][0]).toBe(
      "/api/admin/platform/orgs/11111111-1111-4111-8111-111111111111/apps"
    );
  });

  it("enables and disables an app", async () => {
    apiClient.mockResolvedValue(
      ok({
        orgId: "11111111-1111-4111-8111-111111111111",
        appId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        enabled: true,
        revokedGrants: 0,
      })
    );
    await actions.setOrgAppAction(
      "11111111-1111-4111-8111-111111111111",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      true
    );
    await actions.setOrgAppAction(
      "11111111-1111-4111-8111-111111111111",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      false
    );
    expect(apiClient.mock.calls[0][0]).toBe(
      "/api/admin/platform/orgs/11111111-1111-4111-8111-111111111111/apps/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    );
    expect(apiClient.mock.calls[0][1]).toMatchObject({ method: "PUT" });
    expect(apiClient.mock.calls[1][1]).toMatchObject({ method: "DELETE" });
  });

  it("uploads a logo through postLogo, validating the file first", async () => {
    postLogo.mockResolvedValue({ etag: "e", updatedAt: "t" });
    const fd = new FormData();
    fd.set("file", new File(["x"], "l.png", { type: "image/png" }));
    const res = await actions.uploadOrgLogoAction(
      "11111111-1111-4111-8111-111111111111",
      fd,
      "dark"
    );
    expect(res).toEqual({ ok: true, data: { etag: "e", updatedAt: "t" } });
    expect(postLogo).toHaveBeenCalledWith(
      "/api/admin/platform/orgs/11111111-1111-4111-8111-111111111111/logo",
      fd,
      "dark"
    );

    const bad = new FormData();
    bad.set("file", new File(["x"], "l.gif", { type: "image/gif" }));
    expect(
      await actions.uploadOrgLogoAction("11111111-1111-4111-8111-111111111111", bad, "dark")
    ).toMatchObject({ ok: false });
    expect(
      await actions.uploadOrgLogoAction(
        "11111111-1111-4111-8111-111111111111",
        new FormData(),
        "dark"
      )
    ).toMatchObject({ ok: false });
    expect(postLogo).toHaveBeenCalledTimes(1);
  });

  it("removes a logo", async () => {
    apiClient.mockResolvedValue(ok(null));
    expect(
      await actions.removeOrgLogoAction("11111111-1111-4111-8111-111111111111", "dark")
    ).toEqual({
      ok: true,
      data: null,
    });
    expect(apiClient.mock.calls[0][0]).toBe(
      "/api/admin/platform/orgs/11111111-1111-4111-8111-111111111111/logo"
    );
    expect(apiClient.mock.calls[0][1]).toMatchObject({
      method: "DELETE",
      params: { variant: "dark" },
    });
  });

  it("saves an org's theme", async () => {
    const theme = { mode: "dark", heroColor: null } as const;
    apiClient.mockResolvedValue(ok(theme));
    expect(await actions.saveOrgThemeAction(org.id, theme)).toEqual({ ok: true, data: theme });
    const [path, init] = apiClient.mock.calls[0];
    expect(path).toBe(`/api/admin/platform/orgs/${org.id}/theme`);
    expect(init).toMatchObject({ method: "PUT", body: JSON.stringify(theme) });
  });

  it("refuses invalid arguments with 'Data tidak valid'", async () => {
    const invalid = { ok: false, error: { message: "Data tidak valid" } };
    const id = "11111111-1111-4111-8111-111111111111";
    expect(await actions.createOrgAction({ slug: "Bad Slug", name: "x" })).toMatchObject(invalid);
    expect(await actions.updateOrgAction(id, {})).toMatchObject(invalid);
    expect(await actions.updateOrgAction(id, { id: "x" } as never)).toMatchObject(invalid);
    expect(await actions.updateOrgAction("o1", { name: "x" })).toMatchObject(invalid);
    expect(await actions.setOrgAppAction(id, "a1", true)).toMatchObject(invalid);
    expect(await actions.listOrgAppsAction("o1")).toMatchObject(invalid);
    expect(await actions.removeOrgLogoAction("o1", "dark")).toMatchObject(invalid);
    expect(await actions.removeOrgLogoAction(id, "blue" as never)).toMatchObject(invalid);
    expect(await actions.uploadOrgLogoAction(id, new FormData(), "blue" as never)).toMatchObject(
      invalid
    );
    expect(
      await actions.listOrgsAction({ page: 1, pageSize: 10, extra: 1 } as never)
    ).toMatchObject(invalid);
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("accepts a logo FormData with exactly one file field only", async () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const invalid = { ok: false, error: { message: "Data tidak valid" } };
    const extra = new FormData();
    extra.set("file", new File(["x"], "l.png", { type: "image/png" }));
    extra.set("other", "y");
    expect(await actions.uploadOrgLogoAction(id, extra, "default")).toMatchObject(invalid);
    const wrongName = new FormData();
    wrongName.set("logo", new File(["x"], "l.png", { type: "image/png" }));
    expect(await actions.uploadOrgLogoAction(id, wrongName, "default")).toMatchObject(invalid);
    const notAFile = new FormData();
    notAFile.set("file", "text");
    expect(await actions.uploadOrgLogoAction(id, notAFile, "default")).toMatchObject(invalid);
    expect(await actions.uploadOrgLogoAction(id, "nope" as never, "default")).toMatchObject(
      invalid
    );
    expect(postLogo).not.toHaveBeenCalled();
  });
});

describe("getOrgAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads one organization with its counts and public logo url", async () => {
    apiClient.mockResolvedValue(
      ok({ ...org, logo: { etag: "e1", updatedAt: "t" }, memberCount: 3, enabledAppCount: 2 })
    );
    const res = await actions.getOrgAction(org.id);
    expect(res).toMatchObject({
      ok: true,
      data: { id: org.id, memberCount: 3, enabledAppCount: 2, logoDarkUrl: null },
    });
    expect((res as { data: { logoUrl: string } }).data.logoUrl).toContain(
      "https://auth.example.id"
    );
    expect(apiClient.mock.calls[0]?.[0]).toBe(`/api/admin/platform/orgs/${org.id}`);
  });

  it("refuses an id that is not a UUID", async () => {
    expect(await actions.getOrgAction("../apps")).toMatchObject({ ok: false });
    expect(apiClient).not.toHaveBeenCalled();
  });
});

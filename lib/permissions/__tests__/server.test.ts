import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuthCheckAction = vi.fn();
const hasSession = vi.fn();

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  // React.cache only memoizes inside a server request; make it a passthrough.
  cache: <T>(fn: T) => fn,
}));
vi.mock("@/features/auth/actions/auth-check.actions", () => ({ getAuthCheckAction }));
const listOrgs = vi.fn();
vi.mock("@/lib/session", () => ({ hasSession, authFlow: { listOrgs } }));

const {
  can,
  canAccessRoute,
  getActiveOrg,
  getCurrentUserId,
  getPermissions,
  isPlatformAdmin,
  resolveLandingRoute,
} = await import("../server");

// The gate's own rules are tested in @mono/auth; this checks the app's wiring:
// /v1/auth/check as the source, ROUTE_PERMISSIONS as the map, menu order as landing order.
describe("permissions/server", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hasSession.mockResolvedValue(true);
  });

  it("gates routes and picks the landing route from /v1/auth/check", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["org.member:manage"] });
    expect(await getPermissions()).toEqual(["org.member:manage"]);
    expect(await canAccessRoute("/members")).toBe(true);
    expect(await can("org.role:assign")).toBe(false);
    expect(await resolveLandingRoute()).toBe("/members");
  });

  it("lands platform admins on /orgs and org admins on their first entry", async () => {
    getAuthCheckAction.mockResolvedValue({
      user_id: "u1",
      permissions: ["org.member:manage", "platform:all"],
    });
    expect(await resolveLandingRoute()).toBe("/orgs");
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["org.branding:manage"] });
    expect(await resolveLandingRoute()).toBe("/branding");
  });

  it("lands a full org admin on Anggota, not on the Aktivitas both menus share", async () => {
    getAuthCheckAction.mockResolvedValue({
      user_id: "u1",
      permissions: [
        "org.member:manage",
        "org.role:assign",
        "org.activity:view",
        "org.branding:manage",
      ],
    });
    expect(await resolveLandingRoute()).toBe("/members");
  });

  it("knows a platform admin, and says no while permissions are unknown", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["platform:all"] });
    expect(await isPlatformAdmin()).toBe(true);
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["org.member:manage"] });
    expect(await isPlatformAdmin()).toBe(false);
    vi.spyOn(console, "error").mockImplementation(() => {});
    getAuthCheckAction.mockRejectedValue(new Error("down"));
    expect(await isPlatformAdmin()).toBe(false);
  });

  it("gates an app detail route through the /apps prefix", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["org.member:manage"] });
    expect(await canAccessRoute("/apps/abc")).toBe(false);
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["platform:all"] });
    expect(await canAccessRoute("/apps/abc")).toBe(true);
  });

  it("blocks a mapped route without its permission", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [] });
    expect(await canAccessRoute("/members")).toBe(false);
    expect(await resolveLandingRoute()).toBeNull();
  });

  it("skips the check when signed out", async () => {
    hasSession.mockResolvedValue(false);
    expect(await getPermissions()).toBeNull();
    expect(getAuthCheckAction).not.toHaveBeenCalled();
  });

  it("reads the active org from the same check and counts the user's orgs", async () => {
    const org = { id: "o1", name: "PT Maju Jaya" };
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [], org });
    listOrgs.mockResolvedValue([org, { id: "o2", name: "CV" }]);
    expect(await getActiveOrg()).toEqual({ org, orgCount: 2 });
  });

  it("skips the org list when the token has no org", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [], org: null });
    expect(await getActiveOrg()).toEqual({ org: null, orgCount: 0 });
    expect(listOrgs).not.toHaveBeenCalled();
  });

  it("degrades to the plain brand when signed out or the BE fails", async () => {
    hasSession.mockResolvedValue(false);
    expect(await getActiveOrg()).toEqual({ org: null, orgCount: 0 });

    hasSession.mockResolvedValue(true);
    getAuthCheckAction.mockRejectedValue(new Error("down"));
    expect(await getActiveOrg()).toEqual({ org: null, orgCount: 0 });

    const org = { id: "o1", name: "A" };
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [], org });
    listOrgs.mockRejectedValue(new Error("down"));
    expect(await getActiveOrg()).toEqual({ org, orgCount: 1 });
  });

  it("reads the current user id from the shared check, or null when unavailable", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [] });
    expect(await getCurrentUserId()).toBe("u1");

    getAuthCheckAction.mockRejectedValue(new Error("down"));
    expect(await getCurrentUserId()).toBeNull();

    hasSession.mockResolvedValue(false);
    getAuthCheckAction.mockClear();
    expect(await getCurrentUserId()).toBeNull();
    expect(getAuthCheckAction).not.toHaveBeenCalled();
  });

  it("lets a session-expiry redirect through", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/logout?reason=session_expired;307;",
    });
    getAuthCheckAction.mockRejectedValue(redirect);
    await expect(getActiveOrg()).rejects.toBe(redirect);
  });
});

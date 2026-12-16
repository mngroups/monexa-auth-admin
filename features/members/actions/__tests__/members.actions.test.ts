import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));
vi.mock("@/features/admin-shared/actions/temporary-password", () => ({
  generateTemporaryPassword: () => "Gen-Pass-123456",
}));

const actions = await import("../members.actions");

const OWN = { kind: "own" } as const;
const ORG_ID = "99999999-9999-4999-8999-999999999999";
const ORG = { kind: "org", orgId: ORG_ID } as const;
const USER_ID = "22222222-2222-4222-8222-222222222222";
const ROLE_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const member = {
  userId: "22222222-2222-4222-8222-222222222222",
  email: "b@x.id",
  username: "budi",
  name: "Budi",
  isActive: true,
  mustChangePassword: true,
  roles: [],
};
const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });

function lastCall() {
  const [path, init] = apiClient.mock.calls.at(-1) as [string, Record<string, unknown>];
  return { path, init, body: init.body ? JSON.parse(init.body as string) : undefined };
}

describe("members actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists members with paging params", async () => {
    apiClient.mockResolvedValue(ok({ items: [member], page: 1, pageSize: 10, total: 1 }));
    const res = await actions.listMembersAction(OWN, { page: 1, pageSize: 10, q: "bu" });
    expect(res).toMatchObject({ ok: true, data: { total: 1 } });
    expect(lastCall().path).toBe("/api/admin/org/members");
    expect(lastCall().init).toMatchObject({
      method: "GET",
      params: { page: 1, pageSize: 10, q: "bu" },
    });
  });

  it("creates a member with a server-generated temporary password", async () => {
    apiClient.mockResolvedValue(ok(member));
    const res = await actions.createMemberAction(OWN, {
      email: "b@x.id",
      username: "",
      name: "Budi",
    });
    expect(res).toEqual({ ok: true, data: { member, temporaryPassword: "Gen-Pass-123456" } });
    expect(lastCall().body).toEqual({
      email: "b@x.id",
      name: "Budi",
      temporaryPassword: "Gen-Pass-123456",
    });
  });

  it("sends the username when given", async () => {
    apiClient.mockResolvedValue(ok(member));
    await actions.createMemberAction(OWN, { email: "b@x.id", username: "budi", name: "Budi" });
    expect(lastCall().body.username).toBe("budi");
  });

  it("adds an existing member by email", async () => {
    apiClient.mockResolvedValue(ok(member));
    await actions.addExistingMemberAction(OWN, { email: "b@x.id" });
    expect(lastCall().path).toBe("/api/admin/org/members/existing");
    expect(lastCall().body).toEqual({ email: "b@x.id" });
  });

  it("removes a member", async () => {
    apiClient.mockResolvedValue(ok({ userId: "22222222-2222-4222-8222-222222222222" }));
    const res = await actions.removeMemberAction(OWN, "22222222-2222-4222-8222-222222222222");
    expect(res).toEqual({ ok: true, data: { userId: "22222222-2222-4222-8222-222222222222" } });
    expect(lastCall().init.method).toBe("DELETE");
    expect(lastCall().path).toBe("/api/admin/org/members/22222222-2222-4222-8222-222222222222");
  });

  it("activates and deactivates", async () => {
    apiClient.mockResolvedValue(ok(member));
    await actions.setMemberActiveAction(OWN, "22222222-2222-4222-8222-222222222222", true);
    expect(lastCall().path).toBe(
      "/api/admin/org/members/22222222-2222-4222-8222-222222222222/activate"
    );
    await actions.setMemberActiveAction(OWN, "22222222-2222-4222-8222-222222222222", false);
    expect(lastCall().path).toBe(
      "/api/admin/org/members/22222222-2222-4222-8222-222222222222/deactivate"
    );
  });

  it("resets a password with a server-generated one", async () => {
    apiClient.mockResolvedValue(ok(member));
    const res = await actions.resetMemberPasswordAction(
      OWN,
      "22222222-2222-4222-8222-222222222222"
    );
    expect(res).toEqual({ ok: true, data: { temporaryPassword: "Gen-Pass-123456" } });
    expect(lastCall().path).toBe(
      "/api/admin/org/members/22222222-2222-4222-8222-222222222222/reset-password"
    );
    expect(lastCall().body).toEqual({ temporaryPassword: "Gen-Pass-123456" });
  });

  it("sets roles", async () => {
    apiClient.mockResolvedValue(ok(member));
    await actions.setMemberRolesAction(OWN, "22222222-2222-4222-8222-222222222222", [
      "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    ]);
    expect(lastCall().init.method).toBe("PUT");
    expect(lastCall().body).toEqual({
      roleIds: ["bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "cccccccc-cccc-4ccc-8ccc-cccccccccccc"],
    });
  });

  it("lists the org's roles", async () => {
    apiClient.mockResolvedValue(
      ok([
        {
          id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          name: "Admin",
          description: null,
          appId: "a1",
          appName: "Billing",
        },
      ])
    );
    const res = await actions.listOrgRolesAction(OWN);
    expect(res).toMatchObject({ ok: true, data: [{ id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" }] });
    expect(lastCall().path).toBe("/api/admin/org/roles");
  });

  it("returns the BE message on a refusal", async () => {
    apiClient.mockResolvedValue({ success: false, message: "Tidak boleh", code: 403, data: null });
    expect(
      await actions.removeMemberAction(OWN, "22222222-2222-4222-8222-222222222222")
    ).toMatchObject({
      ok: false,
      error: { message: "Tidak boleh" },
    });
  });

  it("refuses malformed arguments without calling the BE", async () => {
    expect(await actions.removeMemberAction(OWN, "")).toMatchObject({ ok: false });
    expect(
      await actions.createMemberAction(OWN, { email: "", username: "", name: "x" })
    ).toMatchObject({
      ok: false,
    });
    expect(
      await actions.createMemberAction(OWN, { email: "a@b.c", username: "", name: "" })
    ).toMatchObject({ ok: false });
    expect(await actions.addExistingMemberAction(OWN, { email: "" })).toMatchObject({ ok: false });
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("refuses invalid arguments with 'Data tidak valid'", async () => {
    const invalid = { ok: false, error: { message: "Data tidak valid" } };
    expect(await actions.listMembersAction(OWN, { page: 1.5, pageSize: 10 })).toMatchObject(
      invalid
    );
    expect(await actions.removeMemberAction(OWN, "u2")).toMatchObject(invalid);
    expect(await actions.setMemberActiveAction(OWN, "u2", true)).toMatchObject(invalid);
    expect(await actions.resetMemberPasswordAction(OWN, "u2")).toMatchObject(invalid);
    const id = "22222222-2222-4222-8222-222222222222";
    expect(await actions.setMemberRolesAction(OWN, id, ["r1"])).toMatchObject(invalid);
    expect(apiClient).not.toHaveBeenCalled();
  });

  type Scope = Parameters<typeof actions.listMembersAction>[0];
  const everyAction: [string, unknown, (scope: Scope) => Promise<unknown>][] = [
    [
      "/members",
      { items: [], page: 1, pageSize: 10, total: 0 },
      (s) => actions.listMembersAction(s, { page: 1, pageSize: 10 }),
    ],
    ["/roles", [], (s) => actions.listOrgRolesAction(s)],
    ["/members/lookup", { status: "new" }, (s) => actions.lookupMemberAction(s, "b@x.id")],
    [
      "/members/add",
      { member, created: false },
      (s) => actions.addMemberAction(s, { email: "b@x.id", roleIds: [] }),
    ],
    [`/members/${USER_ID}`, { userId: USER_ID }, (s) => actions.removeMemberAction(s, USER_ID)],
    [
      `/members/${USER_ID}/activate`,
      member,
      (s) => actions.setMemberActiveAction(s, USER_ID, true),
    ],
    [
      `/members/${USER_ID}/reset-password`,
      member,
      (s) => actions.resetMemberPasswordAction(s, USER_ID),
    ],
    [
      `/members/${USER_ID}/roles`,
      member,
      (s) => actions.setMemberRolesAction(s, USER_ID, [ROLE_ID]),
    ],
  ];

  it.each(everyAction)(
    "calls %s under /org for own and under /platform/orgs/<id> for an organization",
    async (suffix, data, run) => {
      apiClient.mockResolvedValue(ok(data));
      expect(await run(OWN)).toMatchObject({ ok: true });
      expect(lastCall().path).toBe(`/api/admin/org${suffix}`);
      expect(await run(ORG)).toMatchObject({ ok: true });
      expect(lastCall().path).toBe(`/api/admin/platform/orgs/${ORG_ID}${suffix}`);
    }
  );

  it.each(everyAction)(
    "refuses an orgId that is not a UUID without calling the API (%s)",
    async (_suffix, _data, run) => {
      expect(await run({ kind: "org", orgId: "../apps" })).toMatchObject({
        ok: false,
        error: { message: "Data tidak valid", status: 400 },
      });
      expect(apiClient).not.toHaveBeenCalled();
    }
  );

  it("answers the lookup status for an email", async () => {
    apiClient.mockResolvedValue(ok({ status: "existing" }));
    expect(await actions.lookupMemberAction(OWN, "b@x.id")).toEqual({
      ok: true,
      data: { status: "existing" },
    });
    expect(lastCall().body).toEqual({ email: "b@x.id" });
  });

  it("returns the temporary password only when the account was created", async () => {
    apiClient.mockResolvedValue(ok({ member, created: true }));
    const values = { email: "b@x.id", name: "Budi", username: "", roleIds: [ROLE_ID] };
    expect(await actions.addMemberAction(OWN, values)).toEqual({
      ok: true,
      data: { member, created: true, temporaryPassword: "Gen-Pass-123456" },
    });
    expect(lastCall().body).toEqual({
      email: "b@x.id",
      name: "Budi",
      temporaryPassword: "Gen-Pass-123456",
      roleIds: [ROLE_ID],
    });

    apiClient.mockResolvedValue(ok({ member, created: false }));
    expect(await actions.addMemberAction(OWN, values)).toEqual({
      ok: true,
      data: { member, created: false, temporaryPassword: null },
    });
  });

  it("sends no name or password for an account that already exists", async () => {
    apiClient.mockResolvedValue(ok({ member, created: false }));
    await actions.addMemberAction(OWN, { email: "b@x.id", roleIds: [] });
    expect(lastCall().body).toEqual({ email: "b@x.id", roleIds: [] });
  });

  it("keeps the reason of a refused add", async () => {
    apiClient.mockRejectedValue(
      new ApiError("Username sudah dipakai", 409, 409, undefined, { reason: "username_taken" })
    );
    expect(
      await actions.addMemberAction(OWN, { email: "b@x.id", name: "B", roleIds: [] })
    ).toMatchObject({ ok: false, error: { status: 409, data: { reason: "username_taken" } } });
  });
});

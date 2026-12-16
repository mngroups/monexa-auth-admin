import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ActiveOrgProvider } from "@/features/admin-shared/hooks/use-active-org";
import type { MemberScope } from "../../scope";

const actions = vi.hoisted(() => ({
  listMembersAction: vi.fn(),
  addMemberAction: vi.fn(),
  lookupMemberAction: vi.fn(),
  removeMemberAction: vi.fn(),
}));
vi.mock("../../actions/members.actions", () => actions);
const orgActions = vi.hoisted(() => ({ listOrgsAction: vi.fn(), getOrgAction: vi.fn() }));
vi.mock("@/features/orgs/actions/orgs.actions", () => orgActions);

const { useAddMember, useLookupMember, useMembers, useRemoveMember } = await import(
  "../use-members"
);
const { useOrg, useOrgs } = await import("@/features/orgs/hooks/use-orgs");

const PASSWORD = "Temp-Pass-987654";
const ok = (data: unknown) => ({ ok: true, data });
const page = (name: string) => ok({ items: [{ name }], page: 1, pageSize: 10, total: 1 });
const orgScope = (orgId: string): MemberScope => ({ kind: "org", orgId });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <ActiveOrgProvider orgId="active">{children}</ActiveOrgProvider>
    </QueryClientProvider>
  );
  return { client, wrapper };
}

function cacheContains(client: QueryClient, secret: string) {
  return JSON.stringify([
    client
      .getQueryCache()
      .getAll()
      .map((q) => [q.queryKey, q.state]),
    client
      .getMutationCache()
      .getAll()
      .map((m) => m.state),
  ]).includes(secret);
}

describe("member hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows no members of A while B loads", async () => {
    actions.listMembersAction
      .mockResolvedValueOnce(page("A"))
      .mockReturnValue(new Promise(() => {}));
    const { result, rerender } = renderHook(
      ({ scope }) => useMembers(scope, { page: 1, pageSize: 10 }),
      { wrapper: setup().wrapper, initialProps: { scope: orgScope("A") } }
    );
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ scope: orgScope("B") });
    expect(result.current.data).toBeUndefined();
  });

  it("keeps the previous page while the next page of the same organization loads", async () => {
    actions.listMembersAction
      .mockResolvedValueOnce(page("A"))
      .mockReturnValue(new Promise(() => {}));
    const { result, rerender } = renderHook(
      ({ n }) => useMembers(orgScope("A"), { page: n, pageSize: 10 }),
      { wrapper: setup().wrapper, initialProps: { n: 1 } }
    );
    await waitFor(() => expect(result.current.data).toBeDefined());
    rerender({ n: 2 });
    expect(result.current.data?.items[0]?.name).toBe("A");
  });

  it("keeps the password out of every cache", async () => {
    actions.addMemberAction.mockResolvedValue(
      ok({ member: { userId: "u1" }, created: true, temporaryPassword: PASSWORD })
    );
    const onSecret = vi.fn();
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useAddMember(orgScope("A"), onSecret), { wrapper });
    const added = await act(() =>
      result.current.mutateAsync({ email: "b@x.id", name: "B", roleIds: [] })
    );
    expect(onSecret).toHaveBeenCalledWith(PASSWORD);
    expect(added).toEqual({ member: { userId: "u1" }, created: true });
    expect(cacheContains(client, PASSWORD)).toBe(false);
  });

  it("hands over no secret when the account already existed", async () => {
    actions.addMemberAction.mockResolvedValue(
      ok({ member: { userId: "u1" }, created: false, temporaryPassword: null })
    );
    const onSecret = vi.fn();
    const { result } = renderHook(() => useAddMember(orgScope("A"), onSecret), {
      wrapper: setup().wrapper,
    });
    await act(() => result.current.mutateAsync({ email: "b@x.id", roleIds: [] }));
    expect(onSecret).not.toHaveBeenCalled();
  });

  it("looks an email up in its scope", async () => {
    actions.lookupMemberAction.mockResolvedValue(ok({ status: "member" }));
    const { result } = renderHook(() => useLookupMember(orgScope("A")), {
      wrapper: setup().wrapper,
    });
    const status = await act(() => result.current.mutateAsync("b@x.id"));
    expect(status).toBe("member");
    expect(actions.lookupMemberAction).toHaveBeenCalledWith(orgScope("A"), "b@x.id");
  });

  it("refreshes the organization and the list after a member change", async () => {
    actions.removeMemberAction.mockResolvedValue(ok({ userId: "u1" }));
    actions.listMembersAction.mockResolvedValue(page("A"));
    orgActions.getOrgAction.mockResolvedValue(ok({ id: "A" }));
    orgActions.listOrgsAction.mockResolvedValue(ok({ items: [], page: 1, pageSize: 10, total: 0 }));
    const { result } = renderHook(
      () => ({
        members: useMembers(orgScope("A"), { page: 1, pageSize: 10 }),
        org: useOrg("A"),
        orgs: useOrgs({ page: 1, pageSize: 10 }, { staleTime: 60_000 }),
        remove: useRemoveMember(orgScope("A")),
      }),
      { wrapper: setup().wrapper }
    );
    await waitFor(() => expect(result.current.members.isSuccess).toBe(true));
    await waitFor(() => expect(result.current.org.isSuccess).toBe(true));
    await waitFor(() => expect(result.current.orgs.isSuccess).toBe(true));
    await act(() => result.current.remove.mutateAsync("u1"));
    await waitFor(() => expect(orgActions.getOrgAction).toHaveBeenCalledTimes(2));
    expect(orgActions.listOrgsAction).toHaveBeenCalledTimes(2);
    expect(actions.listMembersAction).toHaveBeenCalledTimes(2);
  });
});

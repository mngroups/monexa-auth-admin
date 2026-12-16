"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { PageParams } from "@/features/admin-shared/schema";
import { ORGS_KEY } from "@/features/orgs/hooks/use-orgs";
import { toast } from "@/lib/toast";

import {
  addExistingMemberAction,
  addMemberAction,
  createMemberAction,
  listMembersAction,
  listOrgRolesAction,
  lookupMemberAction,
  removeMemberAction,
  resetMemberPasswordAction,
  setMemberActiveAction,
  setMemberRolesAction,
} from "../actions/members.actions";
import type { AddMemberValues, CreateMemberValues, ExistingMemberValues } from "../schema";
import { MEMBERS_KEY, type MemberScope, ORG_ROLES_KEY, useScopeKey } from "../scope";

export function useMembers(scope: MemberScope, params: PageParams) {
  const scopeKey = useScopeKey(scope);
  return useQuery({
    queryKey: [...MEMBERS_KEY, ...scopeKey, params],
    queryFn: async () => unwrapServerAction(await listMembersAction(scope, params)),
    // The previous page stays up while the next one loads, but never another organization's.
    placeholderData: (prev, prevQuery) =>
      prevQuery?.queryKey[1] === scopeKey[0] && prevQuery.queryKey[2] === scopeKey[1]
        ? prev
        : undefined,
    staleTime: 0,
  });
}

/** The org's assignable roles; fetched only while the roles modal is open. */
export function useOrgRoles(scope: MemberScope, enabled: boolean) {
  const scopeKey = useScopeKey(scope);
  return useQuery({
    queryKey: [...ORG_ROLES_KEY, ...scopeKey],
    queryFn: async () => unwrapServerAction(await listOrgRolesAction(scope)),
    enabled,
    staleTime: 30_000,
  });
}

/** Shared mutation options: refresh the member lists and the org's counts, toast the BE message on error. */
function useMemberMutationOptions(scope: MemberScope) {
  const scopeKey = useScopeKey(scope);
  const queryClient = useQueryClient();
  return {
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [...MEMBERS_KEY, ...scopeKey] }),
        queryClient.invalidateQueries({ queryKey: ORGS_KEY }),
      ]);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  };
}

/**
 * The generated temporary password is handed to `onSecret` (the caller's
 * component state) from inside the mutation and never returned, so no
 * mutation or query cache entry ever holds it. `gcTime: 0` as a second guard.
 */
export function useCreateMember(scope: MemberScope, onSecret: (temporaryPassword: string) => void) {
  const options = useMemberMutationOptions(scope);
  return useMutation({
    ...options,
    gcTime: 0,
    mutationFn: async (values: CreateMemberValues) => {
      const { member, temporaryPassword } = unwrapServerAction(
        await createMemberAction(scope, values)
      );
      onSecret(temporaryPassword);
      return member;
    },
  });
}

/** One-step add; `onSecret` is called only when a new account was created. */
export function useAddMember(scope: MemberScope, onSecret: (temporaryPassword: string) => void) {
  const options = useMemberMutationOptions(scope);
  return useMutation({
    ...options,
    gcTime: 0,
    mutationFn: async (values: AddMemberValues) => {
      const { member, created, temporaryPassword } = unwrapServerAction(
        await addMemberAction(scope, values)
      );
      if (temporaryPassword) onSecret(temporaryPassword);
      return { member, created };
    },
  });
}

/** Whether an email already has an account; the form shows its own error. */
export function useLookupMember(scope: MemberScope) {
  return useMutation({
    mutationFn: async (email: string) =>
      unwrapServerAction(await lookupMemberAction(scope, email)).status,
  });
}

export function useResetMemberPassword(
  scope: MemberScope,
  onSecret: (temporaryPassword: string) => void
) {
  const options = useMemberMutationOptions(scope);
  return useMutation({
    ...options,
    gcTime: 0,
    mutationFn: async (userId: string) => {
      const { temporaryPassword } = unwrapServerAction(
        await resetMemberPasswordAction(scope, userId)
      );
      onSecret(temporaryPassword);
    },
  });
}

export function useAddExistingMember(scope: MemberScope) {
  const options = useMemberMutationOptions(scope);
  return useMutation({
    ...options,
    mutationFn: async (values: ExistingMemberValues) =>
      unwrapServerAction(await addExistingMemberAction(scope, values)),
  });
}

export function useRemoveMember(scope: MemberScope) {
  const options = useMemberMutationOptions(scope);
  return useMutation({
    ...options,
    mutationFn: async (userId: string) =>
      unwrapServerAction(await removeMemberAction(scope, userId)),
  });
}

export function useSetMemberActive(scope: MemberScope) {
  const options = useMemberMutationOptions(scope);
  return useMutation({
    ...options,
    mutationFn: async (v: { userId: string; active: boolean }) =>
      unwrapServerAction(await setMemberActiveAction(scope, v.userId, v.active)),
  });
}

export function useSetMemberRoles(scope: MemberScope) {
  const options = useMemberMutationOptions(scope);
  return useMutation({
    ...options,
    mutationFn: async (v: { userId: string; roleIds: string[] }) =>
      unwrapServerAction(await setMemberRolesAction(scope, v.userId, v.roleIds)),
  });
}

"use server";

import { apiEnvelope, type ServerActionResult, throwIfFail, wrapServerAction } from "@mono/auth";
import { z } from "zod";

import { generateTemporaryPassword } from "@/features/admin-shared/actions/temporary-password";
import type { PageParams } from "@/features/admin-shared/schema";
import { idSchema, pageParamsSchema, parseInput } from "@/features/admin-shared/validation";
import { apiClient } from "@/lib/session";
import {
  type AddMemberValues,
  addedMemberSchema,
  addMemberSchema,
  type CreateMemberValues,
  createMemberSchema,
  type ExistingMemberValues,
  existingMemberSchema,
  type LookupStatus,
  lookupMemberSchema,
  lookupResultSchema,
  type Member,
  type MembersPage,
  memberSchema,
  membersPageSchema,
  type OrgRole,
  orgRoleSchema,
  removedMemberSchema,
} from "../schema";
import { type MemberScope, memberScopeSchema } from "../scope";

const scopeBase = (scope: unknown): string => {
  const parsed = parseInput(memberScopeSchema, scope);
  return parsed.kind === "org"
    ? `/api/admin/platform/orgs/${encodeURIComponent(parsed.orgId)}`
    : "/api/admin/org";
};

// Errors are wrapped (not thrown) so the BE's Indonesian message survives the
// Server Action boundary in production; hooks unwrap them again.

async function call<S extends z.ZodTypeAny>(
  scope: MemberScope,
  path: string,
  init: { method: string; params?: Record<string, unknown>; body?: unknown },
  data: S
): Promise<z.infer<S>> {
  const res = await apiClient(
    `${scopeBase(scope)}${path}`,
    {
      method: init.method,
      params: init.params,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    },
    apiEnvelope(data)
  );
  throwIfFail(res);
  return (res as { data: unknown }).data as z.infer<S>;
}

const rolesBodySchema = z.object({ roleIds: z.array(idSchema).max(500) });
const memberId = (value: unknown) => encodeURIComponent(parseInput(idSchema, value));

export async function listMembersAction(
  scope: MemberScope,
  params: PageParams
): Promise<ServerActionResult<MembersPage>> {
  return wrapServerAction(() =>
    call(
      scope,
      "/members",
      { method: "GET", params: { ...parseInput(pageParamsSchema, params) } },
      membersPageSchema
    )
  );
}

export async function createMemberAction(
  scope: MemberScope,
  values: CreateMemberValues
): Promise<ServerActionResult<{ member: Member; temporaryPassword: string }>> {
  return wrapServerAction(async () => {
    const input = parseInput(createMemberSchema, values);
    const temporaryPassword = generateTemporaryPassword();
    const member = await call(
      scope,
      "/members",
      {
        method: "POST",
        body: {
          email: input.email,
          username: input.username || undefined,
          name: input.name,
          temporaryPassword,
        },
      },
      memberSchema
    );
    return { member, temporaryPassword };
  });
}

export async function addExistingMemberAction(
  scope: MemberScope,
  values: ExistingMemberValues
): Promise<ServerActionResult<Member>> {
  return wrapServerAction(() =>
    call(
      scope,
      "/members/existing",
      { method: "POST", body: { email: parseInput(existingMemberSchema, values).email } },
      memberSchema
    )
  );
}

export async function lookupMemberAction(
  scope: MemberScope,
  email: string
): Promise<ServerActionResult<{ status: LookupStatus }>> {
  return wrapServerAction(() =>
    call(
      scope,
      "/members/lookup",
      { method: "POST", body: parseInput(lookupMemberSchema, { email }) },
      lookupResultSchema
    )
  );
}

/**
 * Adds a person in one step, creating the account when `name` is given. The
 * password comes back only when the API says it created the account: if the
 * account appeared in the meantime, the generated one was never used.
 */
export async function addMemberAction(
  scope: MemberScope,
  values: AddMemberValues
): Promise<
  ServerActionResult<{ member: Member; created: boolean; temporaryPassword: string | null }>
> {
  return wrapServerAction(async () => {
    const { email, name, username, roleIds } = parseInput(addMemberSchema, values);
    const temporaryPassword = name ? generateTemporaryPassword() : undefined;
    const { member, created } = await call(
      scope,
      "/members/add",
      {
        method: "POST",
        body: { email, name, username: username || undefined, temporaryPassword, roleIds },
      },
      addedMemberSchema
    );
    return { member, created, temporaryPassword: (created && temporaryPassword) || null };
  });
}

export async function removeMemberAction(
  scope: MemberScope,
  userId: string
): Promise<ServerActionResult<{ userId: string }>> {
  return wrapServerAction(() =>
    call(scope, `/members/${memberId(userId)}`, { method: "DELETE" }, removedMemberSchema)
  );
}

export async function setMemberActiveAction(
  scope: MemberScope,
  userId: string,
  active: boolean
): Promise<ServerActionResult<Member>> {
  return wrapServerAction(() =>
    call(
      scope,
      `/members/${memberId(userId)}/${parseInput(z.boolean(), active) ? "activate" : "deactivate"}`,
      { method: "POST" },
      memberSchema
    )
  );
}

export async function resetMemberPasswordAction(
  scope: MemberScope,
  userId: string
): Promise<ServerActionResult<{ temporaryPassword: string }>> {
  return wrapServerAction(async () => {
    const path = `/members/${memberId(userId)}/reset-password`;
    const temporaryPassword = generateTemporaryPassword();
    await call(scope, path, { method: "POST", body: { temporaryPassword } }, memberSchema);
    return { temporaryPassword };
  });
}

export async function setMemberRolesAction(
  scope: MemberScope,
  userId: string,
  roleIds: string[]
): Promise<ServerActionResult<Member>> {
  return wrapServerAction(() =>
    call(
      scope,
      `/members/${memberId(userId)}/roles`,
      { method: "PUT", body: parseInput(rolesBodySchema, { roleIds }) },
      memberSchema
    )
  );
}

export async function listOrgRolesAction(
  scope: MemberScope
): Promise<ServerActionResult<OrgRole[]>> {
  return wrapServerAction(() => call(scope, "/roles", { method: "GET" }, z.array(orgRoleSchema)));
}

import { z } from "zod";

import { useActiveOrgId } from "@/features/admin-shared/hooks/use-active-org";
import { idSchema } from "@/features/admin-shared/validation";

/**
 * Whose members a screen manages: the organization signed in to (`own`, taken
 * from the token by the API) or one a platform admin opened by id (`org`).
 */
export type MemberScope = { kind: "own" } | { kind: "org"; orgId: string };

export const OWN_SCOPE: MemberScope = { kind: "own" };

export const memberScopeSchema: z.ZodType<MemberScope> = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("own") }),
  z.object({ kind: z.literal("org"), orgId: idSchema }),
]);

export const MEMBERS_KEY = ["members"] as const;
export const ORG_ROLES_KEY = ["org-roles"] as const;

/** The part of a query key that keeps one organization's data apart from another's. */
export function useScopeKey(scope: MemberScope): readonly [string, string | null] {
  const activeOrgId = useActiveOrgId();
  return scope.kind === "org" ? ["org", scope.orgId] : ["own", activeOrgId];
}

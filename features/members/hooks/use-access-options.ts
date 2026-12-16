"use client";

import { useOrgApps } from "@/features/orgs/hooks/use-orgs";

import type { MemberScope } from "../scope";
import { useOrgRoles } from "./use-members";

/** What can be ticked for a member. Only a platform admin may read the organization's app list. */
export function useAccessOptions(scope: MemberScope, enabled: boolean) {
  const isOrg = scope.kind === "org";
  const roles = useOrgRoles(scope, enabled);
  const apps = useOrgApps(isOrg ? scope.orgId : "", enabled && isOrg);
  return {
    roles: roles.data ?? [],
    apps: apps.data,
    isLoading: roles.isLoading || apps.isLoading,
    error: roles.error ?? apps.error,
  };
}

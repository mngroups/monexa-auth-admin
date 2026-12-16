import "server-only";

import { isRedirectError } from "@mono/auth";
import { createPermissionGate } from "@mono/auth/server";
import { cache } from "react";

import { ORG_MENU, PLATFORM_MENU } from "@/features/app-shell/constants/menu-items";
import { getAuthCheckAction } from "@/features/auth/actions/auth-check.actions";
import type { Org } from "@/features/auth/schema";
import { authFlow, hasSession } from "@/lib/session";

import { ADMIN_PERMISSIONS } from "./admin";
import { ROUTE_PERMISSIONS } from "./routes";

// One GET /v1/auth/check per request, shared by the gate and the org brand.
const getAuthCheck = cache(getAuthCheckAction);

// Server RBAC gate: permissions from GET /v1/auth/check, cached per request,
// failing open when the check is unreachable (the BE still authorizes).
export const { getPermissions, can, canAccessRoute, resolveLandingRoute } = createPermissionGate({
  routes: ROUTE_PERMISSIONS,
  // Menu order is the landing order. Platform-only entries come first (nobody else may open
  // them); an entry both menus share keeps its place in the organization's.
  landingRoutes: [...PLATFORM_MENU.filter((item) => !ORG_MENU.includes(item)), ...ORG_MENU].map(
    (item) => item.href
  ),
  hasSession,
  fetchPermissions: async () => (await getAuthCheck()).permissions,
});

/** Whether to send the user to the platform's screens. False while permissions are unknown. */
export async function isPlatformAdmin(): Promise<boolean> {
  return (await getPermissions())?.includes(ADMIN_PERMISSIONS.platformAll) ?? false;
}

/**
 * The signed-in user's id from the request-cached check (no second BE call).
 * Null when signed out or the check fails; self-protection then simply hides nothing
 * extra and the BE still refuses self-actions.
 */
export const getCurrentUserId = cache(async (): Promise<string | null> => {
  if (!(await hasSession())) return null;
  return orFallback(async () => (await getAuthCheck()).user_id, null);
});

export type ActiveOrg = { org: Org | null; orgCount: number };

/** Runs `load`; any failure except a session-expiry redirect yields `fallback`. */
async function orFallback<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return fallback;
  }
}

/**
 * The token's active org and how many orgs the user has, for the shell's brand.
 * The org list is only fetched when there is an org, so single-org users never
 * pay for it twice. Fails soft: the brand falls back to the app name.
 */
export const getActiveOrg = cache(async (): Promise<ActiveOrg> => {
  const none: ActiveOrg = { org: null, orgCount: 0 };
  if (!(await hasSession())) return none;
  const org = await orFallback(async () => (await getAuthCheck()).org ?? null, null);
  if (!org) return none;
  const orgCount = await orFallback(async () => (await authFlow.listOrgs()).length, 1);
  return { org, orgCount };
});

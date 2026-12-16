import { ADMIN_APP_NAME, ADMIN_CLIENT_ID } from "@/features/apps/schema";
import type { OrgApp } from "@/features/orgs/schema";

import type { Member, OrgRole } from "../schema";

export type AccessGroup = {
  appId: string;
  appName: string;
  roles: OrgRole[];
  /** Switched off for every organization; known only when the app list is. */
  appInactive: boolean;
};

/**
 * Roles grouped by app, sorted by name, the admin app last. Without `apps`
 * (an organization admin cannot read the app list) an app shows only through
 * its roles, and the admin app is told by its name.
 */
export function groupAccess(roles: OrgRole[], apps?: OrgApp[]): AccessGroup[] {
  const groups = new Map<string, AccessGroup & { isAdminApp: boolean }>();
  for (const app of apps ?? []) {
    if (!app.enabled) continue;
    groups.set(app.appId, {
      appId: app.appId,
      appName: app.name,
      roles: [],
      appInactive: !app.isActive,
      isAdminApp: app.clientId === ADMIN_CLIENT_ID,
    });
  }
  for (const role of roles) {
    const group = groups.get(role.appId) ?? {
      appId: role.appId,
      appName: role.appName,
      roles: [],
      appInactive: false,
      isAdminApp: role.appName === ADMIN_APP_NAME,
    };
    group.roles.push(role);
    groups.set(role.appId, group);
  }
  return [...groups.values()]
    .sort(
      (a, b) =>
        Number(a.isAdminApp) - Number(b.isAdminApp) || a.appName.localeCompare(b.appName, "id")
    )
    .map(({ isAdminApp: _, ...group }) => ({
      ...group,
      roles: group.roles.sort((a, b) => a.name.localeCompare(b.name, "id")),
    }));
}

/** A member's own roles in the shape the access block takes. */
export function memberRoles(member: Member): OrgRole[] {
  return member.roles.map((role) => ({ ...role, appName: role.appName ?? "" }));
}

/** "Commerce: Admin, Staf"; only the roles when the API does not name the app. */
export function accessLabel({ appName, roles }: Pick<AccessGroup, "appName" | "roles">): string {
  const names = roles.map((role) => role.name).join(", ");
  return appName ? `${appName}: ${names}` : names;
}

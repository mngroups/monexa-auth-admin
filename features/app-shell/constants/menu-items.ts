import { isRouteAllowed } from "@mono/auth";
import type { AppShellItem } from "@mono/ui";
import { AppWindow, BookOpen, Building2, History, Image, UserCog, Users } from "lucide-react";

import { ADMIN_PERMISSIONS } from "@/lib/permissions/admin";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";

const ACTIVITY: AppShellItem = { label: "Aktivitas", href: "/activity", icon: History };

/**
 * What a platform admin works with: every organization, from outside. Nothing
 * here depends on the organization they happen to be signed in to.
 */
export const PLATFORM_MENU: AppShellItem[] = [
  { label: "Organisasi", href: "/orgs", icon: Building2 },
  { label: "Semua akun", href: "/users", icon: UserCog },
  { label: "Aplikasi", href: "/apps", icon: AppWindow },
  ACTIVITY,
];

/** What an organization admin works with: the organization signed in to. */
export const ORG_MENU: AppShellItem[] = [
  { label: "Anggota", href: "/members", icon: Users },
  { label: "Tampilan", href: "/branding", icon: Image },
  ACTIVITY,
];

/**
 * The menu for an audience, not just for the permissions: `platform:all` also
 * opens `/members` and `/branding` (they redirect), but never lists them.
 * Unknown permissions (null, the check failed) hide nothing; the API decides.
 */
export function menuFor(permissions: string[] | null): AppShellItem[] {
  if (permissions === null) return [...new Set([...PLATFORM_MENU, ...ORG_MENU])];
  if (permissions.includes(ADMIN_PERMISSIONS.platformAll)) return PLATFORM_MENU;
  const granted = new Set(permissions);
  return ORG_MENU.filter((item) => isRouteAllowed(ROUTE_PERMISSIONS, item.href, granted));
}

/**
 * The in-app user handbook. Open to every signed-in user, so it stays out of
 * both menus: it is never a landing route and never hides the "no access"
 * page. The shell appends it after the gated entries (mobile: Pengaturan screen).
 */
export const HANDBOOK_ITEM: AppShellItem = {
  label: "Handbook",
  href: "/handbook",
  icon: BookOpen,
};

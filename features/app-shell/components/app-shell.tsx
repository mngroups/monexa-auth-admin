"use client";

import { AppShell as MonoAppShell } from "@mono/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { Org } from "@/features/auth/schema";
import { COOKIES } from "@/lib/app-config";
import { ADMIN_PERMISSIONS } from "@/lib/permissions/admin";

import { HANDBOOK_ITEM, menuFor } from "../constants/menu-items";
import { AppLogo, AppMark, OrgSwitcher } from "./org-switcher";

export function AppShell({
  children,
  defaultOpen,
  userName,
  permissions,
  org = null,
  orgCount = 0,
}: {
  children: ReactNode;
  defaultOpen: boolean;
  userName: string;
  /** Null while unknown: the check failed. */
  permissions: string[] | null;
  /** The token's active org; null shows the app name. */
  org?: Org | null;
  orgCount?: number;
}) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const entries = menuFor(permissions);
  // A platform admin works from each organization's page; the active one means nothing to them.
  const isPlatformAdmin = permissions?.includes(ADMIN_PERMISSIONS.platformAll) ?? false;
  const bottomNav = entries.map(({ href, label, icon }) => ({ href, label, icon }));

  return (
    <MonoAppShell
      menu={[...entries, HANDBOOK_ITEM]}
      bottomNav={bottomNav}
      pathname={pathname}
      linkComponent={Link}
      brand={
        <div className="flex min-w-0 flex-col items-start gap-4">
          <AppLogo />
          {!isPlatformAdmin && <OrgSwitcher org={org} orgCount={orgCount} />}
        </div>
      }
      brandMark={<AppMark />}
      user={{ name: userName }}
      onLogout={logout}
      defaultOpen={defaultOpen}
      onOpenChange={(open) => {
        document.cookie = `${COOKIES.sidebarState}=${open}; path=/; max-age=31536000; samesite=lax`;
      }}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-4 pb-[calc(1rem+var(--safe-bottom))] md:px-8 md:py-8 xl:px-12">
        {children}
      </div>
    </MonoAppShell>
  );
}

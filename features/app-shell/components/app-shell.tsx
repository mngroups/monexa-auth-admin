"use client";

import { usePermissions } from "@mono/auth/react";
import { type AppShellItem, filterAppShellMenu, AppShell as MonoAppShell } from "@mono/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { Org } from "@/features/auth/schema";
import { COOKIES } from "@/lib/app-config";

import { HANDBOOK_ITEM, MENU_ITEMS } from "../constants/menu-items";
import { AppLogo, AppMark, OrgSwitcher } from "./org-switcher";

export function AppShell({
  children,
  defaultOpen,
  userName,
  org = null,
  orgCount = 0,
}: {
  children: ReactNode;
  defaultOpen: boolean;
  userName: string;
  /** The token's active org; null shows the app name. */
  org?: Org | null;
  orgCount?: number;
}) {
  const pathname = usePathname();
  const { canAccessRoute } = usePermissions();
  const { logout } = useAuth();
  const gated = filterAppShellMenu(MENU_ITEMS, canAccessRoute);
  const menu = [...gated, HANDBOOK_ITEM];
  const bottomNav = gated
    .filter((item): item is AppShellItem => !("children" in item))
    .map(({ href, label, icon }) => ({ href, label, icon }));

  return (
    <MonoAppShell
      menu={menu}
      bottomNav={bottomNav}
      pathname={pathname}
      linkComponent={Link}
      brand={
        <div className="flex min-w-0 flex-col items-start gap-3">
          <AppLogo />
          <OrgSwitcher org={org} orgCount={orgCount} />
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

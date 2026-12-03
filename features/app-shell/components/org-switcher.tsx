"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  PlainButton,
  Skeleton,
} from "@mono/ui";
import { cn, getErrorMessage } from "@mono/utils";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Building2, Check, ChevronsUpDown } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { listOrgsAction, switchOrgAction } from "@/features/auth/actions/org.actions";
import type { Org } from "@/features/auth/schema";
import { toast } from "@/lib/toast";

/** Distinct from the Organizations page's `["orgs", …]` keys: this is the switcher's own list. */
export const SWITCHER_ORGS_KEY = ["switcher-orgs"] as const;

/**
 * The active org as a chip under the logo, and a menu to switch org when the user has more
 * than one. Lives in the AppShell `brand` slot, so desktop sidebar and mobile top bar share it.
 */
export function OrgSwitcher({ org, orgCount }: { org: Org | null; orgCount: number }) {
  // The logo above already names the app: show only the org.
  if (!org) return null;

  const label = (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
      <Building2 aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">{org.name}</span>
    </span>
  );
  if (orgCount <= 1) return label;
  return <OrgMenu active={org} label={label} />;
}

/** The Monexa "M" on a brand-gradient tile, as on the sign-in page. */
export function AppMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-[10px] bg-linear-to-br from-[#007a91] to-[#009cdf] shadow-sm",
        className
      )}
    >
      <svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M6 24V9l10 9 10-9v15"
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** The sidebar logo: the mark, "Monexa" and the console caption. */
export function AppLogo() {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <AppMark className="size-9" />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-lg font-extrabold tracking-tight text-foreground">
          Monexa
        </span>
        <span className="truncate text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Admin Console
        </span>
      </span>
    </span>
  );
}

function OrgMenu({ active, label }: { active: Org; label: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Loaded on open only; staleTime 0 so membership changes show on the next open.
  const orgs = useQuery({
    queryKey: SWITCHER_ORGS_KEY,
    queryFn: () => listOrgsAction(),
    enabled: open,
    staleTime: 0,
  });

  useEffect(() => {
    if (orgs.error) toast.error(getErrorMessage(orgs.error));
  }, [orgs.error]);

  const switchOrg = useMutation({
    // Pass only the id: a Server Action serializes every argument, and React Query
    // would add its (non-serializable) mutation context as a second one.
    mutationFn: (orgId: string) => switchOrgAction(orgId),
    onSuccess: (result) => {
      // A full reload drops every cached query of the previous org and resolves
      // the landing route from the new org's permissions.
      if (result.ok) window.location.assign("/");
      else toast.error(result.message);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <PlainButton
          type="button"
          disabled={switchOrg.isPending}
          className="flex w-full min-w-0 items-center gap-1 rounded-full text-left"
        >
          {label}
          <ChevronsUpDown aria-hidden className="ml-auto size-4 shrink-0 opacity-60" />
        </PlainButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        {orgs.isPending
          ? [0, 1].map((row) => (
              <Skeleton key={row} data-testid="org-switcher-skeleton" className="m-1 h-7" />
            ))
          : orgs.data?.map((item) => {
              const isActive = item.id === active.id;
              return (
                <DropdownMenuItem
                  key={item.id}
                  aria-current={isActive ? "true" : undefined}
                  onSelect={() => {
                    if (!isActive) switchOrg.mutate(item.id);
                  }}
                >
                  <Check aria-hidden className={cn("size-4", !isActive && "invisible")} />
                  <span className="truncate">{item.name}</span>
                </DropdownMenuItem>
              );
            })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

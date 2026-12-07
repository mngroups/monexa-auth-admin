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
import Image from "next/image";
import { useEffect, useState } from "react";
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

  if (orgCount <= 1) return <OrgChip name={org.name} />;
  return <OrgMenu active={org} />;
}

/** The active org as a pill; with several orgs the switch chevron sits inside it. */
function OrgChip({ name, switchable = false }: { name: string; switchable?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary",
        switchable && "pr-2 transition-colors group-hover:bg-primary/15"
      )}
    >
      <Building2 aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">{name}</span>
      {switchable && <ChevronsUpDown aria-hidden className="size-3.5 shrink-0 opacity-70" />}
    </span>
  );
}

/** The compact Monexa "M" (collapsed sidebar). */
export function AppMark({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/monexa-mark.png"
      alt=""
      width={32}
      height={32}
      priority
      className={cn("size-8 shrink-0 object-contain", className)}
    />
  );
}

/** The sidebar logo: the Monexa wordmark with the console caption under it. */
export function AppLogo() {
  return (
    <span className="flex min-w-0 flex-col items-start gap-2">
      <Image
        src="/brand/monexa-logo.png"
        alt="Monexa"
        width={600}
        height={178}
        priority
        className="h-auto w-full max-w-[152px] object-contain"
      />
      <span className="text-[10px] leading-none font-semibold tracking-[0.18em] text-muted-foreground/70 uppercase">
        Admin Console
      </span>
    </span>
  );
}

function OrgMenu({ active }: { active: Org }) {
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
          className="group inline-flex max-w-full min-w-0 rounded-full text-left focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
        >
          <OrgChip name={active.name} switchable />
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

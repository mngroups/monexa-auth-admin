"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mono/ui";
import { MoreHorizontal } from "lucide-react";
import Link from "next/link";

import type { OrgListItem } from "../schema";

export type OrgAction = "activate" | "deactivate";

export function OrgRowActions({
  org,
  onAction,
}: {
  org: OrgListItem;
  onAction: (action: OrgAction, org: OrgListItem) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="outline" size="sm">
        <Link href={`/orgs/${encodeURIComponent(org.id)}`}>Lihat detail</Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={`Aksi untuk ${org.name}`}>
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {org.isActive ? (
            <DropdownMenuItem onSelect={() => onAction("deactivate", org)}>
              Nonaktifkan
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => onAction("activate", org)}>Aktifkan</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

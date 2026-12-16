"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mono/ui";
import { MoreHorizontal } from "lucide-react";

import { useCurrentUserId } from "@/features/admin-shared/hooks/use-current-user";

import { useCanAssignAccess } from "../hooks/use-can-assign-access";
import type { Member } from "../schema";
import { memberLabel } from "./member-cells";

export type MemberAction = "person" | "reset-password" | "deactivate" | "activate" | "remove";

/** Row actions. The signed-in user's own row gets no menu at all (the BE refuses them too). */
export function MemberRowActions({
  member,
  onAction,
}: {
  member: Member;
  onAction: (action: MemberAction, member: Member) => void;
}) {
  const currentUserId = useCurrentUserId();
  const canAssign = useCanAssignAccess();
  // Fail closed: with the current user unknown, any row could be the user's own,
  // so the self-sensitive actions (everything but "Aktifkan") are hidden everywhere.
  if (member.userId === currentUserId) return null;
  const sensitive = currentUserId !== null;
  if (!sensitive && member.isActive) return null;

  return (
    <div className="flex items-center justify-end gap-1">
      {sensitive && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onAction("person", member)}
        >
          {canAssign && member.roles.length === 0 ? "Atur akses" : "Lihat detail"}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Aksi untuk ${memberLabel(member)}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {sensitive && (
            <DropdownMenuItem onSelect={() => onAction("reset-password", member)}>
              Reset password
            </DropdownMenuItem>
          )}
          {member.isActive ? (
            <DropdownMenuItem onSelect={() => onAction("deactivate", member)}>
              Nonaktifkan
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => onAction("activate", member)}>
              Aktifkan
            </DropdownMenuItem>
          )}
          {sensitive && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => onAction("remove", member)}>
                Keluarkan dari organisasi
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

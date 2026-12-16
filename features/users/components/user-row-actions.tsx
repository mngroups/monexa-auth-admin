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

import type { User } from "../schema";

export type UserAction =
  | "detail"
  | "reset-password"
  | "deactivate"
  | "activate"
  | "grant-admin"
  | "revoke-admin";

export function userLabel(user: User): string {
  return user.name || user.email;
}

/** The signed-in user's own row gets no menu (the BE refuses these on oneself too). */
function UserMenu({
  user,
  onAction,
}: {
  user: User;
  onAction: (action: UserAction, user: User) => void;
}) {
  const currentUserId = useCurrentUserId();
  // Fail closed: with the current user unknown, any row could be the user's own,
  // so the self-sensitive actions (everything but "Aktifkan") are hidden everywhere.
  if (user.id === currentUserId) return null;
  const sensitive = currentUserId !== null;
  if (!sensitive && user.isActive) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Aksi untuk ${userLabel(user)}`}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {sensitive && (
          <>
            {user.isPlatformAdmin ? (
              <DropdownMenuItem onSelect={() => onAction("revoke-admin", user)}>
                Cabut admin platform
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => onAction("grant-admin", user)}>
                Jadikan admin platform
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => onAction("reset-password", user)}>
              Reset password
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {user.isActive ? (
          <DropdownMenuItem variant="destructive" onSelect={() => onAction("deactivate", user)}>
            Nonaktifkan
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => onAction("activate", user)}>Aktifkan</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserRowActions(props: {
  user: User;
  onAction: (action: UserAction, user: User) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => props.onAction("detail", props.user)}
      >
        Lihat detail
      </Button>
      <UserMenu {...props} />
    </div>
  );
}

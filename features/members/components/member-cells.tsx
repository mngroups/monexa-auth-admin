"use client";

import { Badge, StatusLabel } from "@mono/ui";
import { TriangleAlert } from "lucide-react";

import { accessLabel, groupAccess, memberRoles } from "../helpers/group-access";
import type { Member } from "../schema";

export function memberLabel(member: Member): string {
  return member.name || member.email;
}

/** "Commerce: Admin, Staf" per app, or a warning that the person can do nothing yet. */
export function MemberAccess({ member }: { member: Member }) {
  if (member.roles.length === 0) {
    return (
      <StatusLabel tone="warning" icon={<TriangleAlert className="size-3" />}>
        Belum punya akses
      </StatusLabel>
    );
  }
  return (
    <div className="flex flex-wrap gap-1">
      {groupAccess(memberRoles(member)).map((group) => (
        <Badge key={group.appId} variant="secondary">
          {accessLabel(group)}
        </Badge>
      ))}
    </div>
  );
}

/** An account that is off everywhere wins over the membership's own status. */
export function MemberStatus({ member }: { member: Member }) {
  if (member.accountActive === false) return <StatusLabel tone="danger">Akun nonaktif</StatusLabel>;
  return (
    <StatusLabel tone={member.isActive ? "success" : "default"}>
      {member.isActive ? "Aktif" : "Nonaktif"}
    </StatusLabel>
  );
}

export function MemberName({ member, isSelf }: { member: Member; isSelf: boolean }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 font-medium">
        <span className="truncate">{memberLabel(member)}</span>
        {isSelf && <Badge variant="info">Anda</Badge>}
      </div>
      <div className="truncate text-xs text-muted-foreground">{member.email}</div>
    </div>
  );
}

"use client";

import { DynamicModal, InfoNote } from "@mono/ui";
import { useEffect, useState } from "react";

import { memberRoles } from "../helpers/group-access";
import { useCanAssignAccess } from "../hooks/use-can-assign-access";
import type { Member } from "../schema";
import type { MemberScope } from "../scope";
import { AccessFields } from "./access-fields";
import { AccessSection } from "./access-section";
import { MemberStatus, memberLabel } from "./member-cells";

/** Who a member is, whether they can sign in, and what they can do; opened by `member`. */
export function PersonModal({
  scope,
  member,
  pending,
  appsHref,
  onSave,
  onClose,
}: {
  scope: MemberScope;
  member: Member | null;
  pending: boolean;
  appsHref?: string;
  onSave: (member: Member, roleIds: string[]) => void;
  onClose: () => void;
}) {
  const canAssign = useCanAssignAccess();
  // Only what was ticked here: a refresh of the list must not undo it.
  const [draft, setDraft] = useState<string[] | null>(null);
  const userId = member?.userId;
  // A new target starts from its saved roles.
  useEffect(() => setDraft(null), [userId]);

  const value = draft ?? member?.roles.map((role) => role.id) ?? [];
  const accountOff = member?.accountActive === false;

  return (
    <DynamicModal
      open={member !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={member ? memberLabel(member) : "Anggota"}
      confirmLabel="Simpan akses"
      cancelLabel={canAssign ? "Batal" : "Tutup"}
      onConfirm={canAssign && member ? () => onSave(member, value) : undefined}
      onCancel={() => {}}
      confirmDisabled={draft === null}
      loading={pending}
    >
      {member && (
        <div className="space-y-5">
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="min-w-0 break-words">{member.email}</dd>
            {member.username && (
              <>
                <dt className="text-muted-foreground">Username</dt>
                <dd className="min-w-0 break-words">{member.username}</dd>
              </>
            )}
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <MemberStatus member={member} />
            </dd>
          </dl>
          {accountOff && (
            <InfoNote
              type="warning"
              description="Akun ini nonaktif di semua organisasi. Hanya admin platform yang bisa mengaktifkannya, dari Semua akun."
            />
          )}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Akses</h3>
            {value.length === 0 && member.isActive && !accountOff && (
              <InfoNote
                type="warning"
                description="Bisa masuk, tetapi belum bisa melakukan apa pun di aplikasi."
              />
            )}
            {canAssign ? (
              <AccessSection scope={scope} value={value} onChange={setDraft} appsHref={appsHref} />
            ) : (
              <AccessFields
                roles={memberRoles(member)}
                value={value}
                onChange={() => {}}
                readOnly
              />
            )}
          </section>
        </div>
      )}
    </DynamicModal>
  );
}

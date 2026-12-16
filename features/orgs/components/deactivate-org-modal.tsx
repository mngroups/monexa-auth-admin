"use client";

import { ConfirmActionModal } from "@/features/admin-shared/components/confirm-action-modal";

import { useSetOrgActive } from "../hooks/use-orgs";

/** Confirms, then deactivates `org`; open while it is set. */
export function DeactivateOrgModal({
  org,
  onClose,
}: {
  org: { id: string; name: string } | null;
  onClose: () => void;
}) {
  const setActive = useSetOrgActive();
  return (
    <ConfirmActionModal
      open={org !== null}
      title="Nonaktifkan organisasi"
      description={
        org ? `Nonaktifkan ${org.name}? Anggotanya tidak bisa masuk sampai diaktifkan lagi.` : ""
      }
      confirmLabel="Nonaktifkan"
      destructive
      pending={setActive.isPending}
      onConfirm={() => {
        if (org) setActive.mutate({ id: org.id, active: false }, { onSuccess: onClose });
      }}
      onClose={onClose}
    />
  );
}

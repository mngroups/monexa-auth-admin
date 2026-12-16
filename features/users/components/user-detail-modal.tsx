"use client";

import { Badge, DynamicModal, StatusLabel } from "@mono/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import type { User } from "../schema";
import { userLabel } from "./user-row-actions";

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" });

const formatDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "-" : dateFormat.format(date);
};

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

/** One account across organizations; access itself is managed on each organization's page. */
export function UserDetailModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  return (
    <DynamicModal
      open={user !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={user ? userLabel(user) : "Akun"}
      cancelLabel="Tutup"
      onCancel={() => {}}
    >
      {user && (
        <div className="space-y-5">
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
            <Row label="Email">{user.email}</Row>
            {user.username && <Row label="Username">{user.username}</Row>}
            <Row label="Status">
              <StatusLabel tone={user.isActive ? "success" : "default"}>
                {user.isActive ? "Aktif" : "Nonaktif"}
              </StatusLabel>
            </Row>
            {user.isPlatformAdmin && <Row label="Peran platform">Admin platform</Row>}
            <Row label="Dibuat">{formatDate(user.createdAt)}</Row>
          </dl>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Organisasi</h3>
            {user.orgs?.length ? (
              <ul className="divide-y rounded-lg border">
                {user.orgs.map((org) => (
                  <li
                    key={org.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <Link
                      href={`/orgs/${encodeURIComponent(org.id)}?tab=anggota`}
                      className="min-w-0 truncate font-medium text-primary underline underline-offset-2"
                    >
                      {org.name}
                    </Link>
                    {!org.isActive && <Badge variant="secondary">Keanggotaan nonaktif</Badge>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum tergabung di organisasi mana pun. Tambahkan dari halaman organisasinya.
              </p>
            )}
          </section>
        </div>
      )}
    </DynamicModal>
  );
}

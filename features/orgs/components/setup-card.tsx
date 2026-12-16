"use client";

import { Button } from "@mono/ui";
import { CircleCheck, CircleDashed } from "lucide-react";

import type { OrgListItem } from "../schema";

function Step({
  done,
  doneLabel,
  missingLabel,
  action,
  onAction,
}: {
  done: boolean;
  doneLabel: string;
  missingLabel: string;
  action: string;
  onAction: () => void;
}) {
  const Icon = done ? CircleCheck : CircleDashed;
  return (
    <li className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <span className="flex items-center gap-2 text-sm">
        <Icon className={done ? "size-4 text-emerald-600" : "size-4 text-amber-600"} aria-hidden />
        {done ? doneLabel : missingLabel}
      </span>
      {!done && (
        <Button type="button" variant="outline" size="sm" onClick={onAction}>
          {action}
        </Button>
      )}
    </li>
  );
}

/** What a new organization still needs, computed from its counts; gone once nothing is missing. */
export function SetupCard({
  org,
  onPickApps,
  onAddPerson,
}: {
  org: OrgListItem;
  onPickApps: () => void;
  onAddPerson: () => void;
}) {
  const noApps = org.enabledAppCount === 0;
  const noMembers = org.memberCount === 0;
  if (!noApps && !noMembers) return null;
  return (
    <section
      aria-labelledby="setup-title"
      className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 md:p-5"
    >
      <h2 id="setup-title" className="mb-3 text-sm font-semibold">
        Penyiapan belum selesai
      </h2>
      <ul className="space-y-2">
        <Step
          done={!noApps}
          doneLabel="Aplikasi dipilih"
          missingLabel="Belum ada aplikasi"
          action="Pilih aplikasi"
          onAction={onPickApps}
        />
        <Step
          done={!noMembers}
          doneLabel="Sudah ada anggota"
          missingLabel="Belum ada anggota"
          action="Tambah orang"
          onAction={onAddPerson}
        />
      </ul>
    </section>
  );
}

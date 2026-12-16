"use client";

import { PageHeader } from "@mono/ui";

import { useActiveOrg } from "@/features/admin-shared/hooks/use-active-org";

import { OWN_SCOPE } from "../scope";
import { MembersPanel } from "./members-panel";

export function MembersPage() {
  const org = useActiveOrg();
  return (
    <div className="space-y-6">
      <PageHeader
        title={["Anggota", org?.name].filter(Boolean).join(" ")}
        subtitle="Kelola anggota organisasi, akses, dan statusnya."
      />
      <MembersPanel scope={OWN_SCOPE} />
    </div>
  );
}

"use client";

import { Button, InfoNote, PageHeader } from "@mono/ui";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { OneTimeSecretModal } from "@/features/admin-shared/components/one-time-secret-modal";
import { AddPersonForm } from "@/features/members/components/add-person-form";

import { useOrg, useOrgApps } from "../hooks/use-orgs";
import { OrgAppsTab } from "./org-apps-tab";
import { OrgGate } from "./org-page";
import { SetupSteps } from "./setup-steps";

/** Steps 2 and 3, each in the URL and each optional; the organization's page shows what is left. */
export function OrgSetup({ id }: { id: string }) {
  const query = useOrg(id);
  const apps = useOrgApps(id, query.isSuccess);
  const router = useRouter();
  const pathname = usePathname();
  const step = useSearchParams().get("step") === "orang" ? "orang" : "aplikasi";
  // One-time secret: component state only, dropped on close.
  const [secret, setSecret] = useState<string | null>(null);

  const org = query.data;
  if (!org) return <OrgGate query={query} />;

  const orgHref = `/orgs/${encodeURIComponent(org.id)}`;
  const go = (next: "aplikasi" | "orang") =>
    window.history.pushState(null, "", `${pathname}?step=${next}`);
  const finish = () => router.replace(orgHref);
  const hasApp = apps.data?.some((app) => app.enabled) ?? false;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={org.name}
        subtitle="Penyiapan organisasi baru"
        back={{ href: orgHref, label: "Halaman organisasi" }}
        linkComponent={Link}
      />
      <SetupSteps current={step === "aplikasi" ? 2 : 3} />

      {step === "aplikasi" ? (
        <section aria-labelledby="step-title" className="space-y-4">
          <div>
            <h2 id="step-title" className="text-base font-semibold">
              Aplikasi apa yang dipakai?
            </h2>
            <p className="text-sm text-muted-foreground">
              Langsung tersimpan, dan bisa diubah kapan saja.
            </p>
          </div>
          <OrgAppsTab org={org} />
          <div className="flex justify-end">
            <Button
              type="button"
              variant={hasApp ? "default" : "outline"}
              onClick={() => go("orang")}
            >
              {hasApp ? "Lanjut" : "Lewati"}
            </Button>
          </div>
        </section>
      ) : (
        <section aria-labelledby="step-title" className="space-y-4">
          <div>
            <h2 id="step-title" className="text-base font-semibold">
              Siapa orang pertamanya?
            </h2>
            <p className="text-sm text-muted-foreground">
              Biasanya orang yang akan mengelola organisasi ini.
            </p>
          </div>
          {apps.isSuccess && !hasApp && (
            <InfoNote
              type="warning"
              description={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Belum ada aplikasi yang dipakai, jadi belum ada akses untuk diberikan.
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={() => go("aplikasi")}>
                    Pilih aplikasi
                  </Button>
                </div>
              }
            />
          )}
          <div className="rounded-xl border bg-card p-5 md:p-6">
            <AddPersonForm
              scope={{ kind: "org", orgId: org.id }}
              appsHref={`${pathname}?step=aplikasi`}
              onSecret={setSecret}
              // A new account's password must be seen before leaving.
              onDone={({ created }) => {
                if (!created) finish();
              }}
            />
          </div>
          <div className="flex justify-between gap-2">
            <Button type="button" variant="ghost" onClick={() => go("aplikasi")}>
              Kembali
            </Button>
            <Button type="button" variant="outline" onClick={finish}>
              Lewati
            </Button>
          </div>
        </section>
      )}

      <OneTimeSecretModal
        open={secret !== null}
        title="Password sementara"
        label="Password sementara"
        secret={secret ?? ""}
        onClose={() => {
          setSecret(null);
          finish();
        }}
      />
    </div>
  );
}

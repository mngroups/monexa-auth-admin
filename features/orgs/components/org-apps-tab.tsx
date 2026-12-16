"use client";

import { Badge, Skeleton, Switch } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { useState } from "react";

import { ConfirmActionModal } from "@/features/admin-shared/components/confirm-action-modal";
import { ADMIN_CLIENT_ID } from "@/features/apps/schema";

import { useOrgApps, useSetOrgApp } from "../hooks/use-orgs";
import type { OrgApp } from "../schema";

const SELF_SERVICE = "Klien boleh mengelola anggotanya sendiri";

/** Which apps an organization may use; each switch saves at once. */
export function OrgAppsTab({ org }: { org: { id: string; name: string } }) {
  const apps = useOrgApps(org.id, true);
  const setApp = useSetOrgApp(org.id);
  const [confirm, setConfirm] = useState<OrgApp | null>(null);

  function toggle(app: OrgApp, enabled: boolean) {
    if (enabled) setApp.mutate({ appId: app.appId, enabled: true });
    else setConfirm(app);
  }

  if (apps.isLoading) {
    return (
      <div className="space-y-3" data-testid="org-apps-skeleton">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }
  if (apps.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {getErrorMessage(apps.error)}
      </p>
    );
  }
  const all = apps.data ?? [];
  const items = all.filter((app) => app.clientId !== ADMIN_CLIENT_ID);
  const adminApp = all.find((app) => app.clientId === ADMIN_CLIENT_ID);

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada aplikasi terdaftar.</p>
      ) : (
        <ul aria-label="Aplikasi" className="divide-y rounded-lg border bg-card">
          {items.map((app) => (
            <li key={app.appId} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="truncate">{app.name}</span>
                  {!app.isActive && <Badge variant="secondary">Aplikasi nonaktif</Badge>}
                </div>
                <div className="truncate text-xs text-muted-foreground">{app.clientId}</div>
              </div>
              <Switch
                aria-label={app.name}
                checked={app.enabled}
                disabled={setApp.isPending}
                onCheckedChange={(next) => toggle(app, next)}
              />
            </li>
          ))}
        </ul>
      )}
      {adminApp && (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4">
          <div className="min-w-0">
            <p className="font-medium">{SELF_SERVICE}</p>
            <p className="text-xs text-muted-foreground">
              Membuka {adminApp.name} untuk organisasi ini. Setelah itu, beri peran Org Admin ke
              orang yang mengelolanya.
            </p>
          </div>
          <Switch
            aria-label={SELF_SERVICE}
            checked={adminApp.enabled}
            disabled={setApp.isPending}
            onCheckedChange={(next) => toggle(adminApp, next)}
          />
        </div>
      )}
      <ConfirmActionModal
        open={confirm !== null}
        title={confirm ? `Nonaktifkan ${confirm.name} untuk ${org.name}?` : "Nonaktifkan aplikasi"}
        description="Semua anggota organisasi ini langsung keluar dari aplikasi ini."
        confirmLabel="Nonaktifkan"
        destructive
        pending={setApp.isPending}
        onConfirm={() => {
          if (confirm) {
            setApp.mutate(
              { appId: confirm.appId, enabled: false },
              { onSettled: () => setConfirm(null) }
            );
          }
        }}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}

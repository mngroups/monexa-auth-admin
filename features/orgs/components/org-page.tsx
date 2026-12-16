"use client";

import { ApiError } from "@mono/auth";
import { InfoNote, PageHeader, Skeleton, StatusLabel, TabBar } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { MembersPanel } from "@/features/members/components/members-panel";

import { useOrg } from "../hooks/use-orgs";
import { OrgAppearanceTab } from "./org-appearance-tab";
import { OrgAppsTab } from "./org-apps-tab";
import { OrgInfoTab } from "./org-info-tab";
import { SetupCard } from "./setup-card";

const TABS = [
  { key: "anggota", label: "Anggota" },
  { key: "aplikasi", label: "Aplikasi" },
  { key: "tampilan", label: "Tampilan" },
  { key: "info", label: "Info" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const toTab = (value: string | null): Tab => TABS.find((t) => t.key === value)?.key ?? "anggota";

/** The API's answer for an unknown id, and ours for something that is not an id at all. */
const isNotFound = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

/** Loading, "not found" and error states of every screen about one organization. */
export function OrgGate({ query }: { query: { isLoading: boolean; error: unknown } }) {
  if (query.isLoading) {
    return (
      <div className="space-y-6" data-testid="org-skeleton">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (isNotFound(query.error)) {
    return (
      <div className="space-y-3 py-10 text-center">
        <h1 className="text-lg font-semibold">Organisasi tidak ditemukan</h1>
        <p className="text-sm">
          <Link href="/orgs" className="font-medium text-primary underline underline-offset-2">
            Kembali ke Organisasi
          </Link>
        </p>
      </div>
    );
  }
  return (
    <p role="alert" className="text-sm text-destructive">
      {getErrorMessage(query.error)}
    </p>
  );
}

/** Everything about one organization, without making it the active one. */
export function OrgPage({ id }: { id: string }) {
  const query = useOrg(id);
  const pathname = usePathname();
  const tab = toTab(useSearchParams().get("tab"));

  // The patched history API: a tab change needs no round-trip to the server.
  const go = (search: string) => window.history.pushState(null, "", `${pathname}?${search}`);

  const org = query.data;
  if (!org) return <OrgGate query={query} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={org.name}
        subtitle={org.slug}
        back={{ href: "/orgs", label: "Organisasi" }}
        linkComponent={Link}
      >
        <StatusLabel tone={org.isActive ? "success" : "default"}>
          {org.isActive ? "Aktif" : "Nonaktif"}
        </StatusLabel>
      </PageHeader>

      {!org.isActive && (
        <InfoNote
          type="warning"
          description="Organisasi ini nonaktif. Anggotanya tidak bisa masuk sampai diaktifkan lagi."
        />
      )}
      <SetupCard
        org={org}
        onPickApps={() => go("tab=aplikasi")}
        onAddPerson={() => go("tab=anggota&modal=add")}
      />

      {/* Phones: the four tabs share the width instead of scrolling the last one off-screen. */}
      <TabBar
        items={TABS}
        active={tab}
        onChange={(next) => go(`tab=${next}`)}
        aria-label="Detail organisasi"
        className="max-md:[&_[role=tab]]:flex-1 max-md:[&_[role=tab]]:px-1.5"
      />
      {tab === "anggota" && (
        <MembersPanel
          key={org.id}
          scope={{ kind: "org", orgId: org.id }}
          appsHref={`${pathname}?tab=aplikasi`}
        />
      )}
      {tab === "aplikasi" && <OrgAppsTab org={org} />}
      {tab === "tampilan" && <OrgAppearanceTab org={org} />}
      {tab === "info" && <OrgInfoTab org={org} />}
    </div>
  );
}

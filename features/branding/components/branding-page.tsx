"use client";

import { PageHeader, Skeleton } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";

import { useActiveOrg } from "@/features/admin-shared/hooks/use-active-org";

import { useBranding, useRemoveLogo, useSaveTheme, useUploadLogo } from "../hooks/use-branding";
import { APPEARANCE_CARD, AppearanceSections } from "./appearance-sections";

function PageSkeleton() {
  return (
    <div className="space-y-4" data-testid="branding-skeleton">
      <div className={APPEARANCE_CARD}>
        <Skeleton className="mb-4 h-5 w-32" />
        <Skeleton className="h-48 w-full" />
      </div>
      <div className={APPEARANCE_CARD}>
        <Skeleton className="mb-4 h-5 w-48" />
        <Skeleton className="h-48 w-full" />
      </div>
    </div>
  );
}

export function BrandingPage() {
  const org = useActiveOrg();
  const { data, isPending, error } = useBranding();
  const upload = { default: useUploadLogo("default"), dark: useUploadLogo("dark") };
  const remove = { default: useRemoveLogo("default"), dark: useRemoveLogo("dark") };
  const saveTheme = useSaveTheme();

  return (
    <div className="space-y-6">
      <PageHeader
        title={["Tampilan", org?.name].filter(Boolean).join(" ")}
        subtitle="Atur logo dan tema organisasi, termasuk di halaman login."
      />
      {isPending ? (
        <PageSkeleton />
      ) : error || !data ? (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(error)}
        </p>
      ) : (
        <AppearanceSections
          orgName={org?.name ?? ""}
          logoUrl={data.logoUrl}
          logoDarkUrl={data.logoDarkUrl}
          hasLogo={data.hasLogo}
          hasLogoDark={data.hasLogoDark}
          theme={data.theme}
          onUpload={(variant, file) => upload[variant].mutateAsync(file)}
          onRemove={(variant) => remove[variant].mutateAsync()}
          onSaveTheme={saveTheme.mutate}
          savingTheme={saveTheme.isPending}
        />
      )}
    </div>
  );
}

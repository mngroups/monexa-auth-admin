"use client";

import { AppearanceSections } from "@/features/branding/components/appearance-sections";

import { useRemoveOrgLogo, useSaveOrgTheme, useUploadOrgLogo } from "../hooks/use-orgs";
import type { OrgListItem } from "../schema";

export function OrgAppearanceTab({ org }: { org: OrgListItem }) {
  const upload = {
    default: useUploadOrgLogo(org.id, "default"),
    dark: useUploadOrgLogo(org.id, "dark"),
  };
  const remove = {
    default: useRemoveOrgLogo(org.id, "default"),
    dark: useRemoveOrgLogo(org.id, "dark"),
  };
  const saveTheme = useSaveOrgTheme(org.id);
  return (
    <AppearanceSections
      orgName={org.name}
      logoUrl={org.logoUrl}
      logoDarkUrl={org.logoDarkUrl}
      hasLogo={org.logo != null}
      hasLogoDark={org.logoDark != null}
      theme={org.theme}
      onUpload={(variant, file) => upload[variant].mutateAsync(file)}
      onRemove={(variant) => remove[variant].mutateAsync()}
      onSaveTheme={saveTheme.mutate}
      savingTheme={saveTheme.isPending}
    />
  );
}

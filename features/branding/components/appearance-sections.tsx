"use client";

import type { LogoVariant, OrgTheme } from "../schema";
import { DARK_LOGO_HELPER, LIGHT_LOGO_HELPER, LogoUploader } from "./logo-uploader";
import { ThemeForm } from "./theme-form";

export const APPEARANCE_CARD = "rounded-xl border bg-card p-5 md:p-6";

type AppearanceSectionsProps = {
  orgName: string;
  logoUrl: string | null;
  logoDarkUrl: string | null;
  hasLogo: boolean;
  hasLogoDark: boolean;
  /** Absent on an API without themes; the form is then hidden. */
  theme?: OrgTheme;
  onUpload: (variant: LogoVariant, file: File) => Promise<unknown>;
  onRemove: (variant: LogoVariant) => Promise<unknown>;
  onSaveTheme: (theme: OrgTheme) => void;
  savingTheme: boolean;
};

/** An organization's logos and theme: the same for its own admin and for a platform admin. */
export function AppearanceSections({
  orgName,
  logoUrl,
  logoDarkUrl,
  hasLogo,
  hasLogoDark,
  theme,
  onUpload,
  onRemove,
  onSaveTheme,
  savingTheme,
}: AppearanceSectionsProps) {
  return (
    <div className="space-y-4">
      <section className={APPEARANCE_CARD} aria-labelledby="logo-title">
        <h2 id="logo-title" className="mb-4 text-base font-semibold">
          Logo
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <h3 className="text-sm font-medium">Logo (latar terang)</h3>
            <LogoUploader
              label="Logo (latar terang)"
              helperText={LIGHT_LOGO_HELPER}
              currentUrl={logoUrl}
              hasLogo={hasLogo}
              onUpload={async (file) => {
                await onUpload("default", file);
              }}
              onRemove={async () => {
                await onRemove("default");
              }}
            />
          </div>
          <div className="min-w-0 space-y-2">
            <h3 className="text-sm font-medium">Logo versi putih (latar gelap)</h3>
            <LogoUploader
              tone="dark"
              label="Logo versi putih (latar gelap)"
              helperText={DARK_LOGO_HELPER}
              currentUrl={logoDarkUrl}
              hasLogo={hasLogoDark}
              onUpload={async (file) => {
                await onUpload("dark", file);
              }}
              onRemove={async () => {
                await onRemove("dark");
              }}
            />
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Perubahan logo dapat memakan waktu hingga 5 menit untuk tampil di semua aplikasi.
        </p>
      </section>
      {theme && (
        <section className={APPEARANCE_CARD} aria-labelledby="theme-title">
          <h2 id="theme-title" className="mb-4 text-base font-semibold">
            Tema aplikasi
          </h2>
          <ThemeForm
            theme={theme}
            orgName={orgName}
            logoUrl={logoUrl}
            onSave={onSaveTheme}
            saving={savingTheme}
          />
        </section>
      )}
    </div>
  );
}

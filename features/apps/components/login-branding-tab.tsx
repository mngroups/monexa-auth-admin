"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingInput, FloatingTextarea, Form, Skeleton, StatusLabel } from "@mono/ui";
import { cn, getErrorMessage } from "@mono/utils";
import { useEffect } from "react";
import { type Control, useForm, useWatch } from "react-hook-form";

import { LogoUploader } from "@/features/branding/components/logo-uploader";
import { PORTAL_URL_NOTE } from "@/features/branding/schema";

import { isReadableOnWhite } from "../helpers/contrast";
import {
  useAppBranding,
  useRemoveAppImage,
  useUpdateAppBranding,
  useUploadAppImage,
} from "../hooks/use-apps";
import {
  APP_IMAGE_LIMITS,
  type App,
  type AppBranding,
  type AppBrandingFormValues,
  appBrandingFormSchema,
  BODY_MAX,
  brandingToFormValues,
  DEFAULT_COLOR_FROM,
  DEFAULT_COLOR_TO,
  EMPTY_BRANDING_FORM,
  HEADLINE_MAX,
  HEX_COLOR,
  toBrandingInput,
} from "../schema";
import { LoginShowcasePreview } from "./login-showcase-preview";

const CARD = "rounded-xl border bg-card p-5 md:p-6";

function Counter({
  control,
  name,
  max,
}: {
  control: Control<AppBrandingFormValues>;
  name: "headline" | "body";
  max: number;
}) {
  const value = useWatch({ control, name });
  return (
    <p className="text-right text-xs text-muted-foreground" data-testid={`${name}-counter`}>
      {value.length}/{max}
    </p>
  );
}

function ColorField({
  control,
  name,
  label,
  fallback,
  setValue,
}: {
  control: Control<AppBrandingFormValues>;
  name: "colorFrom" | "colorTo";
  label: string;
  fallback: string;
  setValue: (value: string) => void;
}) {
  const value = useWatch({ control, name });
  const valid = HEX_COLOR.test(value);
  return (
    <div className="space-y-1.5">
      <div className="flex items-start gap-2">
        <input
          type="color"
          aria-label={`${label} (pemilih warna)`}
          value={valid ? value.toLowerCase() : fallback}
          onChange={(e) => setValue(e.target.value)}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
        />
        <div className="min-w-0 flex-1">
          <FloatingInput control={control} name={name} label={label} placeholder="#0f766e" />
        </div>
      </div>
      {valid ? (
        <StatusLabel tone={isReadableOnWhite(value) ? "success" : "warning"}>
          {isReadableOnWhite(value) ? "Kontras cukup" : "Terlalu terang"}
        </StatusLabel>
      ) : null}
    </div>
  );
}

function Editor({ app, branding }: { app: App; branding: AppBranding }) {
  const update = useUpdateAppBranding(app.id, app.clientId);
  const uploadLogo = useUploadAppImage(app.id, app.clientId, "logo");
  const removeLogo = useRemoveAppImage(app.id, app.clientId, "logo");
  const uploadPreview = useUploadAppImage(app.id, app.clientId, "preview");
  const removePreview = useRemoveAppImage(app.id, app.clientId, "preview");
  const form = useForm<AppBrandingFormValues>({
    resolver: zodResolver(appBrandingFormSchema),
    mode: "onChange",
    defaultValues: brandingToFormValues(branding),
  });
  const { isValid, isDirty } = form.formState;

  // Re-sync only when the saved text/colours change (an image upload refetches the
  // same values) and never over the admin's unsaved edits.
  const savedKey = JSON.stringify(brandingToFormValues(branding));
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the saved values, not the object identity
  useEffect(() => {
    const saved = brandingToFormValues(branding);
    const sameAsForm =
      JSON.stringify(toBrandingInput(form.getValues())) === JSON.stringify(toBrandingInput(saved));
    if (!form.formState.isDirty || sameAsForm) form.reset(saved);
  }, [savedKey]);

  const live = useWatch({ control: form.control });
  const submit = form.handleSubmit((values) => update.mutate(toBrandingInput(values)));
  const setColor = (name: "colorFrom" | "colorTo") => (value: string) =>
    form.setValue(name, value, { shouldDirty: true, shouldValidate: true });
  const hasText = Boolean(
    branding.headline || branding.body || branding.colorFrom || branding.colorTo
  );
  // The real page lives on the app's own origin; without a redirect URI there is nothing to open.
  const loginUrl = (() => {
    try {
      const url = new URL(app.redirectUris[0] ?? "");
      return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Form {...form}>
          <form onSubmit={submit} className={cn(CARD, "space-y-4")} noValidate>
            <div>
              <FloatingInput control={form.control} name="headline" label="Judul" />
              <Counter control={form.control} name="headline" max={HEADLINE_MAX} />
            </div>
            <div>
              <FloatingTextarea control={form.control} name="body" label="Deskripsi" rows={3} />
              <Counter control={form.control} name="body" max={BODY_MAX} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ColorField
                control={form.control}
                name="colorFrom"
                label="Warna awal"
                fallback={DEFAULT_COLOR_FROM}
                setValue={setColor("colorFrom")}
              />
              <ColorField
                control={form.control}
                name="colorTo"
                label="Warna akhir"
                fallback={DEFAULT_COLOR_TO}
                setValue={setColor("colorTo")}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Kosongkan untuk memakai tampilan bawaan Monexa. Teks putih harus terbaca di atas kedua
              warna.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!hasText || update.isPending}
                onClick={() =>
                  update.mutate(
                    { headline: null, body: null, colorFrom: null, colorTo: null },
                    { onSuccess: () => form.reset(EMPTY_BRANDING_FORM) }
                  )
                }
              >
                Kembalikan ke default
              </Button>
              <Button type="submit" disabled={!(isValid && isDirty) || update.isPending}>
                Simpan
              </Button>
            </div>
          </form>
        </Form>

        <div className={cn(CARD, "space-y-6")}>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Logo aplikasi</h3>
            <LogoUploader
              label="Logo aplikasi"
              noun="logo"
              testId="app-logo-dropzone"
              maxBytes={APP_IMAGE_LIMITS.logo.maxBytes}
              helperText="PNG, JPG, atau WebP · maksimal 512 KB."
              aspectHint="Logo putih/terang tampil di atas warna gradien."
              removeDescription="Halaman login kembali memakai teks Monexa tanpa logo aplikasi."
              currentUrl={branding.logoUrl}
              hasLogo={branding.hasLogo}
              onUpload={async (file) => {
                await uploadLogo.mutateAsync(file);
              }}
              onRemove={async () => {
                await removeLogo.mutateAsync();
              }}
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Gambar pratinjau</h3>
            <LogoUploader
              label="Gambar pratinjau"
              noun="gambar pratinjau"
              testId="app-preview-dropzone"
              maxBytes={APP_IMAGE_LIMITS.preview.maxBytes}
              helperText="PNG, JPG, atau WebP · maksimal 1,5 MB."
              aspectHint="Disarankan 16:10, min 1200 px."
              removeDescription="Kartu gambar pada halaman login akan hilang."
              currentUrl={branding.previewUrl}
              hasLogo={branding.hasPreview}
              onUpload={async (file) => {
                await uploadPreview.mutateAsync(file);
              }}
              onRemove={async () => {
                await removePreview.mutateAsync();
              }}
            />
          </div>
          {(branding.hasLogo || branding.hasPreview) &&
          !(branding.logoUrl ?? branding.previewUrl) ? (
            <p className="text-xs text-muted-foreground">{PORTAL_URL_NOTE}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-3 lg:sticky lg:top-4 lg:self-start">
        <div className={cn(CARD, "space-y-3")}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Pratinjau</h3>
            {loginUrl ? (
              <a
                href={loginUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary underline-offset-4 hover:underline"
              >
                Lihat halaman login
              </a>
            ) : null}
          </div>
          <LoginShowcasePreview
            values={{
              appName: app.name,
              headline: live.headline ?? "",
              body: live.body ?? "",
              colorFrom: HEX_COLOR.test(live.colorFrom ?? "") ? (live.colorFrom as string) : "",
              colorTo: HEX_COLOR.test(live.colorTo ?? "") ? (live.colorTo as string) : "",
              logoUrl: branding.logoUrl,
              previewUrl: branding.previewUrl,
            }}
          />
          <p className="text-xs text-muted-foreground">
            Perkiraan tampilan panel kiri halaman login. Gambar dan logo yang sudah tersimpan
            langsung tampil.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Platform admins edit the app's sign-in showcase here (monexa-auth reads it by client_id). */
export function LoginBrandingTab({ app }: { app: App }) {
  const branding = useAppBranding(app.id, app.clientId);
  if (branding.isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-2" data-testid="login-branding-skeleton">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (branding.isError || !branding.data) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {getErrorMessage(branding.error)}
      </p>
    );
  }
  return <Editor app={app} branding={branding.data} />;
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingInput, Form } from "@mono/ui";
import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";

import {
  DEFAULT_THEME,
  HERO_COLOR,
  type OrgTheme,
  type ThemeFormValues,
  themeFormSchema,
} from "../schema";
import { LoginPreview } from "./login-preview";
import { ThemePreview } from "./theme-preview";

const MODES = [
  { value: "light", label: "Terang", Icon: Sun },
  { value: "dark", label: "Gelap", Icon: Moon },
] as const;
/** What the colour picker opens on while the org uses the app's own colour. */
const DEFAULT_HERO = "#0097b2";

const toForm = (t: OrgTheme): ThemeFormValues => ({ mode: t.mode, heroColor: t.heroColor ?? "" });

type ThemeFormProps = {
  theme: OrgTheme;
  /** Shown on the sign-in preview. */
  orgName: string;
  logoUrl: string | null;
  onSave: (theme: OrgTheme) => void;
  saving: boolean;
};

/** Light or dark and one hero colour, with a live preview. Used by the org's own page and the platform's. */
export function ThemeForm({ theme, orgName, logoUrl, onSave, saving }: ThemeFormProps) {
  const form = useForm<ThemeFormValues>({
    resolver: zodResolver(themeFormSchema),
    mode: "onChange",
    defaultValues: toForm(theme),
  });
  const { isValid, isDirty } = form.formState;

  // Follows the saved theme; a refetch that changes nothing leaves unsaved edits alone.
  useEffect(() => {
    form.reset({ mode: theme.mode, heroColor: theme.heroColor ?? "" });
  }, [theme.mode, theme.heroColor, form]);

  const live = useWatch({ control: form.control }) as ThemeFormValues;
  const typed = live.heroColor.trim();
  const heroColor = HERO_COLOR.test(typed) ? typed.toLowerCase() : null;
  const isDefault = theme.mode === DEFAULT_THEME.mode && theme.heroColor === null;
  const submit = form.handleSubmit((v) =>
    onSave({ mode: v.mode, heroColor: v.heroColor ? v.heroColor.toLowerCase() : null })
  );

  return (
    <Form {...form}>
      <form onSubmit={submit} className="@container space-y-5" noValidate>
        <div className="grid gap-5 @2xl:grid-cols-2">
          <div className="space-y-5">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Mode</legend>
              <div className="grid grid-cols-2 gap-2">
                {MODES.map(({ value, label, Icon }) => (
                  <label
                    key={value}
                    // `relative` keeps the hidden radio inside: otherwise it stretches a bottom sheet.
                    className="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm font-medium has-checked:border-primary has-checked:bg-primary/10 has-checked:text-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
                  >
                    <input
                      type="radio"
                      value={value}
                      className="sr-only"
                      {...form.register("mode")}
                    />
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <input
                  type="color"
                  aria-label="Warna utama (pemilih warna)"
                  value={heroColor ?? DEFAULT_HERO}
                  onChange={(e) =>
                    form.setValue("heroColor", e.target.value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  className="h-11 w-12 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
                />
                <div className="min-w-0 flex-1">
                  <FloatingInput
                    control={form.control}
                    name="heroColor"
                    label="Warna utama"
                    placeholder="#0f766e"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Dipakai untuk tombol, link, dan menu aktif. Kosongkan untuk warna bawaan aplikasi.
                Warna disesuaikan otomatis bila perlu agar tetap terbaca.
              </p>
            </div>
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">Pratinjau aplikasi</p>
              <ThemePreview mode={live.mode} heroColor={heroColor} />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Pratinjau halaman login</p>
              <LoginPreview orgName={orgName} logoUrl={logoUrl} heroColor={heroColor} />
              <p className="text-xs text-muted-foreground">
                Tampil untuk orang yang pernah masuk ke organisasi ini di browser yang sama. Login
                pertama memakai tampilan Monexa.
              </p>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Berlaku untuk semua anggota organisasi di Project Tracker dan panel admin Omza. Muat ulang
          aplikasinya setelah sekitar 30 detik untuk melihat perubahan.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={(isDefault && !isDirty) || saving}
            // Nothing is saved yet: only the edits need undoing.
            onClick={() => (isDefault ? form.reset(toForm(theme)) : onSave(DEFAULT_THEME))}
          >
            Kembalikan ke default
          </Button>
          <Button type="submit" className="min-h-11" disabled={!(isValid && isDirty) || saving}>
            {saving ? "Menyimpan" : "Simpan"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

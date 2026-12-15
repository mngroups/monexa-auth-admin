import { z } from "zod";

export const logoMetaSchema = z.object({ etag: z.string(), updatedAt: z.string() });
export type LogoMeta = z.infer<typeof logoMetaSchema>;

export const HERO_COLOR = /^#[0-9a-fA-F]{6}$/;

/** How the org's apps look; `heroColor` null means the app's own colour. */
export const orgThemeSchema = z.object({
  mode: z.enum(["light", "dark"]),
  heroColor: z.string().regex(HERO_COLOR).nullable(),
});
export type OrgTheme = z.infer<typeof orgThemeSchema>;

export const DEFAULT_THEME: OrgTheme = { mode: "light", heroColor: null };

export const themeFormSchema = z.object({
  mode: orgThemeSchema.shape.mode,
  heroColor: z.union([
    z.literal(""),
    z.string().trim().regex(HERO_COLOR, "Gunakan format #RRGGBB, misalnya #0F766E."),
  ]),
});
export type ThemeFormValues = z.infer<typeof themeFormSchema>;

export const brandingSchema = z.object({
  slug: z.string(),
  name: z.string(),
  logo: logoMetaSchema.nullable(),
  logoDark: logoMetaSchema.nullable().optional(),
  /** Absent on a BE that has no themes yet; the form is then hidden. */
  theme: orgThemeSchema.optional(),
});

/** `default` is the colour logo for light backgrounds; `dark` the white version for dark ones. */
export const logoVariantSchema = z.enum(["default", "dark"]);
export type LogoVariant = z.infer<typeof logoVariantSchema>;

/** `hasLogo`/`hasLogoDark` stay true even when the URL is null because AUTH_PORTAL_URL is unset. */
export type Branding = {
  slug: string;
  logoUrl: string | null;
  logoDarkUrl: string | null;
  hasLogo: boolean;
  hasLogoDark: boolean;
  theme?: OrgTheme;
};

export const PORTAL_URL_NOTE = "AUTH_PORTAL_URL belum diatur — logo tidak bisa ditampilkan.";

/** Mirrors the BE: PNG, JPEG or WebP up to 512 KB. */
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const LOGO_MAX_BYTES = 524_288;
export const LOGO_TYPE_ERROR = "Logo harus berupa PNG, JPG, atau WebP.";
export const LOGO_SIZE_ERROR = "Ukuran logo maksimal 512 KB.";

/** The client-side check; returns the message to show, or null when the file may be sent. */
export function validateLogo(file: { type: string; size: number }): string | null {
  if (!(LOGO_TYPES as readonly string[]).includes(file.type)) return LOGO_TYPE_ERROR;
  if (file.size > LOGO_MAX_BYTES) return LOGO_SIZE_ERROR;
  return null;
}

const formatLimit = (bytes: number): string =>
  bytes >= 1_048_576
    ? `${(bytes / 1_048_576).toLocaleString("id-ID")} MB`
    : `${Math.round(bytes / 1024)} KB`;

/**
 * Like `validateLogo`, for any image slot: PNG/JPEG/WebP up to `maxBytes`.
 * `noun` is the slot's name in the message ("logo", "gambar pratinjau").
 */
export function validateImage(
  file: { type: string; size: number },
  { maxBytes, noun }: { maxBytes: number; noun: string }
): string | null {
  const label = noun.charAt(0).toUpperCase() + noun.slice(1);
  if (!(LOGO_TYPES as readonly string[]).includes(file.type))
    return `${label} harus berupa PNG, JPG, atau WebP.`;
  if (file.size > maxBytes) return `Ukuran ${noun} maksimal ${formatLimit(maxBytes)}.`;
  return null;
}

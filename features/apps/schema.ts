import { z } from "zod";
import { pageOf } from "@/features/admin-shared/schema";

/** The admin UI's own OAuth client; the BE and this UI both refuse to deactivate it. */
export const ADMIN_CLIENT_ID = "monexa-admin";
/** Its seeded name, for places that get an app's name but not its client id. */
export const ADMIN_APP_NAME = "Monexa Admin";

export const GRANTS = ["password", "authorization_code", "client_credentials"] as const;
export type Grant = (typeof GRANTS)[number];
export const GRANT_LABELS: Record<Grant, string> = {
  password: "Password",
  authorization_code: "Authorization code",
  client_credentials: "Client credentials (layanan)",
};

export const appSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  name: z.string(),
  redirectUris: z.array(z.string()),
  postLogoutRedirectUris: z.array(z.string()),
  allowedGrants: z.array(z.enum(GRANTS)),
  accessTtlSeconds: z.number(),
  refreshTtlSeconds: z.number(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export const appsPageSchema = pageOf(appSchema);
/** POST /apps: the app plus its plaintext secret, returned only here. */
export const appCreatedSchema = appSchema.extend({ clientSecret: z.string() });
export const rotatedSecretSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  clientSecret: z.string(),
});

export const permissionSchema = z.object({
  permission: z.string(),
  description: z.string().nullable().optional(),
});
export const permissionsSchema = z.array(permissionSchema);

export const roleSchema = z.object({
  id: z.string(),
  appId: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  permissions: z.array(z.string()),
  createdAt: z.string(),
});
export const rolesSchema = z.array(roleSchema);

export type App = z.infer<typeof appSchema>;
export type AppsPage = z.infer<typeof appsPageSchema>;
export type AppPermission = z.infer<typeof permissionSchema>;
export type AppRole = z.infer<typeof roleSchema>;

/** Body of POST /apps; PATCH takes the same fields minus `clientId`. */
export type AppInput = {
  clientId: string;
  name: string;
  redirectUris?: string[];
  postLogoutRedirectUris?: string[];
  allowedGrants?: Grant[];
  accessTtlSeconds?: number;
  refreshTtlSeconds?: number;
};
export type AppUpdateInput = Omit<AppInput, "clientId">;

/** The BE's bounds and defaults (monexa-auth `apps.routes.ts`). Empty = let the BE decide. */
export const TTL_LIMITS = {
  access: { min: 60, max: 86_400, default: 600 },
  refresh: { min: 300, max: 31_536_000, default: 604_800 },
} as const;

const ttl = (limits: { min: number; max: number }) =>
  z
    .string()
    .trim()
    .regex(/^\d*$/, "Isi dengan angka bulat")
    .refine(
      (v) => v === "" || (Number(v) >= limits.min && Number(v) <= limits.max),
      `Harus antara ${limits.min.toLocaleString("id-ID")} dan ${limits.max.toLocaleString("id-ID")} detik`
    );

/** One URI per line; blank lines and surrounding spaces are dropped. */
export const parseLines = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

export const URL_LINES_MESSAGE =
  "Setiap baris harus URL lengkap, mis. https://app.contoh.id/auth/callback";
// The BE accepts absolute http(s) URLs only.
const absoluteUrl = z.url({ protocol: /^https?$/ });
const urlLines = z
  .string()
  .refine((text) => parseLines(text).every((line) => absoluteUrl.safeParse(line).success), {
    message: URL_LINES_MESSAGE,
  });

export const appFormSchema = z.object({
  clientId: z.string().trim().min(1, "Client ID wajib diisi"),
  name: z.string().trim().min(1, "Nama wajib diisi"),
  redirectUris: urlLines,
  postLogoutRedirectUris: urlLines,
  allowedGrants: z.array(z.enum(GRANTS)).min(1, "Pilih minimal satu grant"),
  accessTtlSeconds: ttl(TTL_LIMITS.access),
  refreshTtlSeconds: ttl(TTL_LIMITS.refresh),
});
export type AppFormValues = z.infer<typeof appFormSchema>;

export const EMPTY_APP_FORM: AppFormValues = {
  clientId: "",
  name: "",
  redirectUris: "",
  postLogoutRedirectUris: "",
  allowedGrants: ["authorization_code"],
  // The BE's own defaults, so the form shows what an untouched create would get.
  accessTtlSeconds: String(TTL_LIMITS.access.default),
  refreshTtlSeconds: String(TTL_LIMITS.refresh.default),
};

export const appToFormValues = (app: App): AppFormValues => ({
  clientId: app.clientId,
  name: app.name,
  redirectUris: app.redirectUris.join("\n"),
  postLogoutRedirectUris: app.postLogoutRedirectUris.join("\n"),
  allowedGrants: app.allowedGrants,
  accessTtlSeconds: String(app.accessTtlSeconds),
  refreshTtlSeconds: String(app.refreshTtlSeconds),
});

export function toAppInput(values: AppFormValues): AppInput {
  return {
    clientId: values.clientId.trim(),
    name: values.name.trim(),
    redirectUris: parseLines(values.redirectUris),
    postLogoutRedirectUris: parseLines(values.postLogoutRedirectUris),
    allowedGrants: values.allowedGrants,
    ...(values.accessTtlSeconds ? { accessTtlSeconds: Number(values.accessTtlSeconds) } : {}),
    ...(values.refreshTtlSeconds ? { refreshTtlSeconds: Number(values.refreshTtlSeconds) } : {}),
  };
}

export function toAppUpdateInput(values: AppFormValues): AppUpdateInput {
  const { clientId: _clientId, ...rest } = toAppInput(values);
  return rest;
}

export const roleFormSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(80, "Nama maksimal 80 karakter"),
  // An empty string is what the BE accepts to clear a description (omitting it keeps the old one).
  description: z.string().trim().max(300, "Deskripsi maksimal 300 karakter"),
});
export type RoleFormValues = z.infer<typeof roleFormSchema>;

export const permissionFormSchema = z.object({
  permission: z.string().trim().min(1, "Permission wajib diisi"),
  description: z.string().trim(),
});
export type PermissionFormValues = z.infer<typeof permissionFormSchema>;

/* ---- Server Action argument schemas (the actions parse their input with these) ---- */

/** `group[.resource[.sub]]:action`, as the BE's `permissionString`. */
export const permissionStringSchema = z
  .string()
  .max(120)
  .regex(/^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)*:[a-z][a-z0-9_-]*$/);

const requestUrls = z.array(z.url({ protocol: /^https?$/ })).max(50);
const appInputFields = {
  name: z.string().trim().min(1).max(120),
  redirectUris: requestUrls.optional(),
  postLogoutRedirectUris: requestUrls.optional(),
  allowedGrants: z.array(z.enum(GRANTS)).min(1).optional(),
  accessTtlSeconds: z
    .number()
    .int()
    .min(TTL_LIMITS.access.min)
    .max(TTL_LIMITS.access.max)
    .optional(),
  refreshTtlSeconds: z
    .number()
    .int()
    .min(TTL_LIMITS.refresh.min)
    .max(TTL_LIMITS.refresh.max)
    .optional(),
};
export const appCreateInputSchema = z
  .object({ clientId: z.string().trim().min(1).max(63), ...appInputFields })
  .strict();
export const appUpdateInputSchema = z.object(appInputFields).strict();

const roleDescription = z.string().trim().max(300);
export const permissionInputSchema = z
  .object({ permission: permissionStringSchema, description: roleDescription.optional() })
  .strict();
export const roleCreateInputSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: roleDescription.optional(),
    permissions: z.array(permissionStringSchema).max(500).optional(),
  })
  .strict();
export const roleUpdateInputSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    description: roleDescription.optional(),
  })
  .strict();
export const rolePermissionsSchema = z
  .object({ permissions: z.array(permissionStringSchema).max(500) })
  .strict();

// --- Tampilan login (per-app sign-in showcase) ---

export const HEADLINE_MAX = 80;
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
export const DEFAULT_COLOR_FROM = "#007a91";
export const DEFAULT_COLOR_TO = "#009cdf";
export const BODY_MAX = 240;
export const APP_IMAGE_KINDS = ["logo", "preview"] as const;
export type AppImageKind = (typeof APP_IMAGE_KINDS)[number];
export const appImageKindSchema = z.enum(APP_IMAGE_KINDS);
/** Mirrors the BE: logo 512 KB, preview 1.5 MB. */
export const APP_IMAGE_LIMITS: Record<AppImageKind, { maxBytes: number; noun: string }> = {
  logo: { maxBytes: 524_288, noun: "logo" },
  preview: { maxBytes: 1_572_864, noun: "gambar pratinjau" },
};

const imageMetaSchema = z.object({ etag: z.string(), size: z.number(), updatedAt: z.string() });
/** GET/PUT /apps/:id/branding and PUT/DELETE /apps/:id/images/:kind. */
export const appBrandingResponseSchema = z.object({
  headline: z.string().nullable(),
  body: z.string().nullable(),
  colorFrom: z.string().nullable(),
  colorTo: z.string().nullable(),
  logo: imageMetaSchema.nullable(),
  preview: imageMetaSchema.nullable(),
});
export type AppBrandingResponse = z.infer<typeof appBrandingResponseSchema>;

/** What the browser gets: the BE data with the public image URLs resolved server-side. */
export type AppBranding = {
  headline: string | null;
  body: string | null;
  colorFrom: string | null;
  colorTo: string | null;
  logoUrl: string | null;
  previewUrl: string | null;
  hasLogo: boolean;
  hasPreview: boolean;
};

export const HEX_MESSAGE = "Format warna harus #rrggbb";
const hexColor = z.string().trim().regex(HEX_COLOR, HEX_MESSAGE);
const optionalHex = z.union([z.literal(""), hexColor]);

/** The form's values: empty string = unset. */
export const appBrandingFormSchema = z.object({
  headline: z.string().trim().max(HEADLINE_MAX, `Maksimal ${HEADLINE_MAX} karakter`),
  body: z.string().trim().max(BODY_MAX, `Maksimal ${BODY_MAX} karakter`),
  colorFrom: optionalHex,
  colorTo: optionalHex,
});
export type AppBrandingFormValues = z.infer<typeof appBrandingFormSchema>;

/** PUT body: any field may be null (cleared). */
export const appBrandingInputSchema = z
  .object({
    headline: z.string().max(HEADLINE_MAX).nullable(),
    body: z.string().max(BODY_MAX).nullable(),
    colorFrom: z.string().regex(HEX_COLOR).nullable(),
    colorTo: z.string().regex(HEX_COLOR).nullable(),
  })
  .strict();
export type AppBrandingInput = z.infer<typeof appBrandingInputSchema>;

export const EMPTY_BRANDING_FORM: AppBrandingFormValues = {
  headline: "",
  body: "",
  colorFrom: "",
  colorTo: "",
};

export const brandingToFormValues = (b: AppBranding): AppBrandingFormValues => ({
  headline: b.headline ?? "",
  body: b.body ?? "",
  colorFrom: b.colorFrom ?? "",
  colorTo: b.colorTo ?? "",
});

export const toBrandingInput = (v: AppBrandingFormValues): AppBrandingInput => ({
  headline: v.headline.trim() || null,
  body: v.body.trim() || null,
  colorFrom: v.colorFrom.trim().toLowerCase() || null,
  colorTo: v.colorTo.trim().toLowerCase() || null,
});

import { getAuthPortalUrl } from "@/lib/app-config";

import type { AppBranding, AppBrandingResponse, AppImageKind } from "../schema";

/** The public image URL on the auth portal, or null without an image or portal URL. Server-side only. */
export function buildAppImageUrl(
  clientId: string,
  kind: AppImageKind,
  meta: { etag: string } | null
): string | null {
  const portal = getAuthPortalUrl();
  if (!meta || !portal) return null;
  return `${portal}/branding/apps/${encodeURIComponent(clientId)}/${kind}?v=${encodeURIComponent(meta.etag)}`;
}

export function toAppBranding(clientId: string, data: AppBrandingResponse): AppBranding {
  return {
    headline: data.headline,
    body: data.body,
    colorFrom: data.colorFrom,
    colorTo: data.colorTo,
    logoUrl: buildAppImageUrl(clientId, "logo", data.logo),
    previewUrl: buildAppImageUrl(clientId, "preview", data.preview),
    hasLogo: data.logo != null,
    hasPreview: data.preview != null,
  };
}

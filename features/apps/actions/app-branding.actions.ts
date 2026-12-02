"use server";

import {
  ApiError,
  apiEnvelope,
  type ServerActionResult,
  throwIfFail,
  wrapServerAction,
} from "@mono/auth";
import { z } from "zod";
import { idSchema, parseInput } from "@/features/admin-shared/validation";
import { postMultipart } from "@/features/branding/actions/upload-logo";
import { parseLogoForm } from "@/features/branding/helpers/logo-form";
import { validateImage } from "@/features/branding/schema";
import { apiClient } from "@/lib/session";

import { toAppBranding } from "../helpers/branding-urls";
import {
  APP_IMAGE_LIMITS,
  type AppBranding,
  type AppBrandingInput,
  appBrandingInputSchema,
  appBrandingResponseSchema,
  appImageKindSchema,
} from "../schema";

const BASE = "/api/admin/platform/apps";
const clientIdSchema = z.string().min(1).max(200);
const response = apiEnvelope(appBrandingResponseSchema);

const target = (appId: unknown, clientId: unknown) => ({
  path: `${BASE}/${encodeURIComponent(parseInput(idSchema, appId))}`,
  clientId: parseInput(clientIdSchema, clientId),
});

// `clientId` only builds the public image URLs in the answer; the BE addresses the app by id.

export async function getAppBrandingAction(
  appId: string,
  clientId: string
): Promise<ServerActionResult<AppBranding>> {
  return wrapServerAction(async () => {
    const t = target(appId, clientId);
    const res = await apiClient(`${t.path}/branding`, { method: "GET" }, response);
    throwIfFail(res);
    return toAppBranding(
      t.clientId,
      (res as { data: z.infer<typeof appBrandingResponseSchema> }).data
    );
  });
}

/** Sets or clears (null) the headline, body and gradient colours. */
export async function updateAppBrandingAction(
  appId: string,
  clientId: string,
  values: AppBrandingInput
): Promise<ServerActionResult<AppBranding>> {
  return wrapServerAction(async () => {
    const t = target(appId, clientId);
    const res = await apiClient(
      `${t.path}/branding`,
      { method: "PUT", body: JSON.stringify(parseInput(appBrandingInputSchema, values)) },
      response
    );
    throwIfFail(res);
    return toAppBranding(
      t.clientId,
      (res as { data: z.infer<typeof appBrandingResponseSchema> }).data
    );
  });
}

export async function uploadAppImageAction(
  appId: string,
  clientId: string,
  kind: string,
  formData: FormData
): Promise<ServerActionResult<AppBranding>> {
  return wrapServerAction(async () => {
    const t = target(appId, clientId);
    const chosen = parseInput(appImageKindSchema, kind);
    const file = parseLogoForm(formData);
    // The BE re-checks; refusing here means a bad file is never forwarded.
    const refusal = validateImage(file, APP_IMAGE_LIMITS[chosen]);
    if (refusal) throw new ApiError(refusal, 422, 422);
    const data = await postMultipart(
      `${t.path}/images/${chosen}`,
      formData,
      appBrandingResponseSchema
    );
    return toAppBranding(t.clientId, data);
  });
}

export async function removeAppImageAction(
  appId: string,
  clientId: string,
  kind: string
): Promise<ServerActionResult<AppBranding>> {
  return wrapServerAction(async () => {
    const t = target(appId, clientId);
    const chosen = parseInput(appImageKindSchema, kind);
    const res = await apiClient(`${t.path}/images/${chosen}`, { method: "DELETE" }, response);
    throwIfFail(res);
    return toAppBranding(
      t.clientId,
      (res as { data: z.infer<typeof appBrandingResponseSchema> }).data
    );
  });
}

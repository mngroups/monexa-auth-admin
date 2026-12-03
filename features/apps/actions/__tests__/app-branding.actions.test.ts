import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const actions = await import("../app-branding.actions");

const APP = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const data = {
  headline: "Halo",
  body: null,
  colorFrom: "#0f766e",
  colorTo: null,
  logo: { etag: "e1", size: 10, updatedAt: "2026-01-01T00:00:00.000Z" },
  preview: null,
};
const call = () => apiClient.mock.calls[0] as [string, Record<string, unknown>];

describe("app branding actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.AUTH_PORTAL_URL = "https://auth.example.id/";
  });

  it("gets the branding and resolves the public image URLs", async () => {
    apiClient.mockResolvedValue(ok(data));
    const res = await actions.getAppBrandingAction(APP, "billing");
    expect(call()[0]).toBe(`/api/admin/platform/apps/${APP}/branding`);
    expect(call()[1]).toMatchObject({ method: "GET" });
    expect(res).toMatchObject({
      ok: true,
      data: {
        headline: "Halo",
        logoUrl: "https://auth.example.id/branding/apps/billing/logo?v=e1",
        previewUrl: null,
        hasLogo: true,
        hasPreview: false,
      },
    });
  });

  it("leaves URLs null without a portal URL", async () => {
    delete process.env.AUTH_PORTAL_URL;
    apiClient.mockResolvedValue(ok(data));
    expect(await actions.getAppBrandingAction(APP, "billing")).toMatchObject({
      ok: true,
      data: { logoUrl: null, hasLogo: true },
    });
  });

  it("PUTs the text and colours, nulls included", async () => {
    apiClient.mockResolvedValue(ok(data));
    const body = { headline: null, body: null, colorFrom: null, colorTo: null };
    expect(await actions.updateAppBrandingAction(APP, "billing", body)).toMatchObject({ ok: true });
    expect(call()[0]).toBe(`/api/admin/platform/apps/${APP}/branding`);
    expect(call()[1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse(call()[1].body as string)).toEqual(body);
  });

  it("refuses a malformed colour or an over-long headline before calling the BE", async () => {
    const base = { headline: null, body: null, colorFrom: null, colorTo: null };
    for (const bad of [{ colorFrom: "red" }, { headline: "x".repeat(81) }, { extra: 1 }]) {
      const res = await actions.updateAppBrandingAction(APP, "billing", {
        ...base,
        ...bad,
      } as never);
      expect(res).toMatchObject({ ok: false });
    }
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("refuses a bad app id", async () => {
    expect(await actions.getAppBrandingAction("nope", "billing")).toMatchObject({ ok: false });
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("uploads an image as multipart to the kind's endpoint", async () => {
    apiClient.mockResolvedValue(ok(data));
    const form = new FormData();
    form.set("file", new File([new Uint8Array(10)], "a.png", { type: "image/png" }));
    const res = await actions.uploadAppImageAction(APP, "billing", "preview", form);
    expect(res).toMatchObject({ ok: true });
    expect(call()[0]).toBe(`/api/admin/platform/apps/${APP}/images/preview`);
    expect(call()[1]).toMatchObject({ method: "PUT", body: form });
  });

  it("refuses a wrong type, an oversized file (per kind) and an unknown kind", async () => {
    const form = (type: string, size: number) => {
      const f = new FormData();
      f.set("file", new File([new Uint8Array(size)], "a", { type }));
      return f;
    };
    expect(
      await actions.uploadAppImageAction(APP, "b", "logo", form("image/gif", 5))
    ).toMatchObject({
      ok: false,
      error: { message: "Logo harus berupa PNG, JPG, atau WebP." },
    });
    expect(
      await actions.uploadAppImageAction(APP, "b", "logo", form("image/png", 524_289))
    ).toMatchObject({ ok: false, error: { message: "Ukuran logo maksimal 512 KB." } });
    expect(
      await actions.uploadAppImageAction(APP, "b", "preview", form("image/png", 1_572_865))
    ).toMatchObject({ ok: false, error: { message: "Ukuran gambar pratinjau maksimal 1,5 MB." } });
    expect(
      await actions.uploadAppImageAction(APP, "b", "banner", form("image/png", 5))
    ).toMatchObject({
      ok: false,
    });
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("deletes an image", async () => {
    apiClient.mockResolvedValue(ok({ ...data, logo: null }));
    expect(await actions.removeAppImageAction(APP, "billing", "logo")).toMatchObject({
      ok: true,
      data: { hasLogo: false },
    });
    expect(call()[0]).toBe(`/api/admin/platform/apps/${APP}/images/logo`);
    expect(call()[1]).toMatchObject({ method: "DELETE" });
  });

  it("surfaces the BE's refusal", async () => {
    apiClient.mockResolvedValue({
      success: false,
      message: "Warna terlalu terang untuk teks putih",
      code: 422,
    });
    expect(
      await actions.updateAppBrandingAction(APP, "billing", {
        headline: null,
        body: null,
        colorFrom: "#ffffff",
        colorTo: null,
      })
    ).toMatchObject({ ok: false, error: { message: "Warna terlalu terang untuk teks putih" } });
  });
});

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = vi.hoisted(() => ({
  getAppBrandingAction: vi.fn(),
  updateAppBrandingAction: vi.fn(),
  uploadAppImageAction: vi.fn(),
  removeAppImageAction: vi.fn(),
}));
vi.mock("../../actions/app-branding.actions", () => actions);

const { LoginBrandingTab } = await import("../login-branding-tab");

const ok = <T,>(data: T) => ({ ok: true as const, data });
const app = {
  id: "a1",
  clientId: "billing",
  name: "Billing",
  redirectUris: ["https://b.id/auth/callback"],
  postLogoutRedirectUris: [],
  allowedGrants: ["authorization_code" as const],
  accessTtlSeconds: 900,
  refreshTtlSeconds: 86400,
  isActive: true,
  createdAt: "t",
  updatedAt: "t",
};
const empty = {
  headline: null,
  body: null,
  colorFrom: null,
  colorTo: null,
  logoUrl: null,
  previewUrl: null,
  hasLogo: false,
  hasPreview: false,
};
const saved = { ...empty, headline: "Tagihan mudah", colorFrom: "#0f766e", colorTo: "#134e4a" };

describe("LoginBrandingTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    actions.getAppBrandingAction.mockResolvedValue(ok(empty));
  });

  it("shows the generic default in the preview and the app's login link", async () => {
    renderWithProviders(<LoginBrandingTab app={app} />);
    expect(await screen.findByTestId("showcase-headline")).toHaveTextContent(
      "Satu akun untuk semua layanan Monexa."
    );
    expect(screen.getByRole("link", { name: "Lihat halaman login" })).toHaveAttribute(
      "href",
      "https://b.id"
    );
    expect(actions.getAppBrandingAction).toHaveBeenCalledWith("a1", "billing");
  });

  it("omits the login link for a non-http redirect URI", async () => {
    renderWithProviders(<LoginBrandingTab app={{ ...app, redirectUris: ["myapp://cb"] }} />);
    await screen.findByTestId("showcase-headline");
    expect(screen.queryByRole("link", { name: "Lihat halaman login" })).toBeNull();
  });

  it("keeps unsaved text when an image upload refetches the branding", async () => {
    actions.uploadAppImageAction.mockResolvedValue(ok(empty));
    renderWithProviders(<LoginBrandingTab app={app} />);
    const headline = await screen.findByRole("textbox", { name: "Judul" });
    await userEvent.type(headline, "Belum disimpan");
    const input = screen.getByTestId("app-logo-dropzone-input");
    const png = new File([new Uint8Array(100)], "logo.png", { type: "image/png" });
    await userEvent.upload(input, png, { applyAccept: false });
    const group = screen.getByRole("group", { name: "Logo aplikasi" });
    const save = (await screen.findAllByRole("button", { name: "Simpan" })).find((b) =>
      group.contains(b)
    ) as HTMLElement;
    actions.getAppBrandingAction.mockClear();
    await userEvent.click(save);
    await waitFor(() => expect(actions.getAppBrandingAction).toHaveBeenCalled());
    await waitFor(() => expect(actions.uploadAppImageAction).toHaveBeenCalled());
    expect(screen.getByRole("textbox", { name: "Judul" })).toHaveValue("Belum disimpan");
    expect(screen.getByTestId("showcase-headline")).toHaveTextContent("Belum disimpan");
  });

  it("omits the login link when the app has no usable redirect URI", async () => {
    renderWithProviders(<LoginBrandingTab app={{ ...app, redirectUris: [] }} />);
    await screen.findByTestId("showcase-headline");
    expect(screen.queryByRole("link", { name: "Lihat halaman login" })).toBeNull();
  });

  it("shows a skeleton, then an error when the load fails", async () => {
    actions.getAppBrandingAction.mockResolvedValue({
      ok: false,
      error: { message: "Gagal memuat", status: 500 },
    });
    renderWithProviders(<LoginBrandingTab app={app} />);
    expect(screen.getByTestId("login-branding-skeleton")).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("Gagal memuat");
  });

  it("updates the live preview, counts characters and saves the trimmed values", async () => {
    actions.updateAppBrandingAction.mockResolvedValue(ok(saved));
    renderWithProviders(<LoginBrandingTab app={app} />);
    const headline = await screen.findByRole("textbox", { name: "Judul" });
    await userEvent.type(headline, "Tagihan mudah");
    expect(screen.getByTestId("showcase-headline")).toHaveTextContent("Tagihan mudah");
    expect(screen.getByTestId("headline-counter")).toHaveTextContent("13/80");
    await userEvent.type(screen.getByRole("textbox", { name: "Warna awal" }), "#0F766E");
    await userEvent.type(screen.getByRole("textbox", { name: "Warna akhir" }), "#134e4a");
    await userEvent.click(screen.getAllByRole("button", { name: "Simpan" })[0]);
    await waitFor(() =>
      expect(actions.updateAppBrandingAction).toHaveBeenCalledWith("a1", "billing", {
        headline: "Tagihan mudah",
        body: null,
        colorFrom: "#0f766e",
        colorTo: "#134e4a",
      })
    );
  });

  it("warns on a colour too light for white text and accepts a dark one", async () => {
    renderWithProviders(<LoginBrandingTab app={app} />);
    const from = await screen.findByRole("textbox", { name: "Warna awal" });
    await userEvent.type(from, "#f5f5f5");
    expect(await screen.findByText("Terlalu terang")).toBeInTheDocument();
    await userEvent.clear(from);
    await userEvent.type(from, "#0f766e");
    expect(await screen.findByText("Kontras cukup")).toBeInTheDocument();
  });

  it("refuses a malformed colour and a too-long headline", async () => {
    renderWithProviders(<LoginBrandingTab app={app} />);
    await userEvent.type(await screen.findByRole("textbox", { name: "Warna awal" }), "merah");
    expect(await screen.findByText("Format warna harus #rrggbb")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Simpan" })[0]).toBeDisabled();
    const headline = screen.getByRole("textbox", { name: "Judul" });
    await userEvent.type(headline, "x".repeat(81));
    expect(await screen.findByText("Maksimal 80 karakter")).toBeInTheDocument();
  });

  it("takes a colour from the native picker", async () => {
    renderWithProviders(<LoginBrandingTab app={app} />);
    await screen.findByTestId("showcase-headline");
    const picker = screen.getByLabelText("Warna awal (pemilih warna)");
    await userEvent.click(picker);
    // user-event cannot drive a native colour dialog; set the value directly.
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.change(picker, { target: { value: "#112233" } });
    expect(await screen.findAllByDisplayValue("#112233")).toHaveLength(2);
    expect(screen.getByText("Kontras cukup")).toBeInTheDocument();
  });

  it("resets to the default with all nulls", async () => {
    actions.getAppBrandingAction.mockResolvedValue(ok(saved));
    actions.updateAppBrandingAction.mockResolvedValue(ok(empty));
    renderWithProviders(<LoginBrandingTab app={app} />);
    await userEvent.click(await screen.findByRole("button", { name: "Kembalikan ke default" }));
    await waitFor(() =>
      expect(actions.updateAppBrandingAction).toHaveBeenCalledWith("a1", "billing", {
        headline: null,
        body: null,
        colorFrom: null,
        colorTo: null,
      })
    );
  });

  it("disables the reset when nothing is customised", async () => {
    renderWithProviders(<LoginBrandingTab app={app} />);
    expect(await screen.findByRole("button", { name: "Kembalikan ke default" })).toBeDisabled();
  });

  it("uploads a logo and a preview image, and removes a saved logo", async () => {
    actions.getAppBrandingAction.mockResolvedValue(
      ok({ ...empty, logoUrl: "https://auth/x/logo?v=1", hasLogo: true })
    );
    actions.uploadAppImageAction.mockResolvedValue(ok(empty));
    actions.removeAppImageAction.mockResolvedValue(ok(empty));
    renderWithProviders(<LoginBrandingTab app={app} />);
    const input = await screen.findByTestId("app-preview-dropzone-input");
    const png = new File([new Uint8Array(100)], "shot.png", { type: "image/png" });
    await userEvent.upload(input, png, { applyAccept: false });
    const group = screen.getByRole("group", { name: "Gambar pratinjau" });
    await userEvent.click(
      (await screen.findAllByRole("button", { name: "Simpan" })).find((b) =>
        group.contains(b)
      ) as HTMLElement
    );
    await waitFor(() => expect(actions.uploadAppImageAction).toHaveBeenCalled());
    const args = actions.uploadAppImageAction.mock.calls[0];
    expect(args.slice(0, 3)).toEqual(["a1", "billing", "preview"]);
    expect((args[3] as FormData).get("file")).toBe(png);

    await userEvent.click(screen.getByRole("button", { name: "Hapus logo" }));
    await userEvent.click(await screen.findByRole("button", { name: "Hapus" }));
    await waitFor(() =>
      expect(actions.removeAppImageAction).toHaveBeenCalledWith("a1", "billing", "logo")
    );
  });

  it("notes a missing portal URL when images exist but cannot be shown", async () => {
    actions.getAppBrandingAction.mockResolvedValue(ok({ ...empty, hasLogo: true }));
    renderWithProviders(<LoginBrandingTab app={app} />);
    expect((await screen.findAllByText(/AUTH_PORTAL_URL belum diatur/)).length).toBeGreaterThan(0);
  });
});

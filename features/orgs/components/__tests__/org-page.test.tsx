import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActiveOrgProvider } from "@/features/admin-shared/hooks/use-active-org";
import { CurrentUserProvider } from "@/features/admin-shared/hooks/use-current-user";
import { renderWithProviders } from "@/test-utils/render";

const actions = vi.hoisted(() => ({
  listOrgsAction: vi.fn(),
  getOrgAction: vi.fn(),
  createOrgAction: vi.fn(),
  updateOrgAction: vi.fn(),
  setOrgActiveAction: vi.fn(),
  listOrgAppsAction: vi.fn(),
  setOrgAppAction: vi.fn(),
  uploadOrgLogoAction: vi.fn(),
  removeOrgLogoAction: vi.fn(),
  saveOrgThemeAction: vi.fn(),
}));
vi.mock("../../actions/orgs.actions", () => actions);

const memberActions = vi.hoisted(() => ({
  listMembersAction: vi.fn(),
  listOrgRolesAction: vi.fn(),
  lookupMemberAction: vi.fn(),
  addMemberAction: vi.fn(),
  removeMemberAction: vi.fn(),
  setMemberActiveAction: vi.fn(),
  resetMemberPasswordAction: vi.fn(),
  setMemberRolesAction: vi.fn(),
}));
vi.mock("@/features/members/actions/members.actions", () => memberActions);

const { OrgPage } = await import("../org-page");

const ok = <T,>(data: T) => ({ ok: true as const, data });
const fail = (message: string) => ({ ok: false as const, error: { message, status: 409 } });

const base = { createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
const acme = {
  ...base,
  id: "o1",
  slug: "acme",
  name: "Acme",
  isActive: true,
  logo: { etag: "e1", updatedAt: "t" },
  logoUrl: "https://auth.example.id/branding/orgs/acme/logo?v=e1",
  logoDark: { etag: "d1", updatedAt: "t" },
  logoDarkUrl: "https://auth.example.id/branding/orgs/acme/logo?variant=dark&v=d1",
  memberCount: 2,
  enabledAppCount: 1,
};
const beta = {
  ...base,
  id: "o2",
  slug: "beta",
  name: "Beta",
  isActive: false,
  logo: null,
  logoUrl: null,
  logoDark: null,
  logoDarkUrl: null,
};
const THEME = { mode: "light", heroColor: null };
const apps = [
  { appId: "a1", clientId: "c1", name: "Billing", isActive: true, enabled: true },
  { appId: "a2", clientId: "c2", name: "Reports", isActive: true, enabled: false },
  { appId: "a3", clientId: "c3", name: "Legacy", isActive: false, enabled: false },
];

function renderOrg(org: Record<string, unknown> = acme, tab = "", activeOrgId = "platform") {
  actions.getOrgAction.mockResolvedValue(ok(org));
  window.history.replaceState(null, "", tab ? `/?tab=${tab}` : "/");
  return renderWithProviders(
    <ActiveOrgProvider orgId={activeOrgId}>
      <CurrentUserProvider userId="u1">
        <OrgPage id={org.id as string} />
      </CurrentUserProvider>
    </ActiveOrgProvider>
  );
}

const SETUP = "Penyiapan belum selesai";

describe("OrgPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.listOrgAppsAction.mockResolvedValue(ok(apps));
    memberActions.listOrgRolesAction.mockResolvedValue(ok([]));
    memberActions.listMembersAction.mockResolvedValue(
      ok({ items: [], page: 1, pageSize: 10, total: 0 })
    );
  });

  it("opens the tab in ?tab= and keeps it in the URL, defaulting to anggota", async () => {
    renderOrg();
    expect(await screen.findByRole("heading", { level: 1, name: "Acme" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Anggota" })).toHaveAttribute("aria-selected", "true");
    await waitFor(() =>
      expect(memberActions.listMembersAction).toHaveBeenCalledWith(
        { kind: "org", orgId: "o1" },
        { page: 1, pageSize: 10 }
      )
    );
    await userEvent.click(screen.getByRole("tab", { name: "Info" }));
    expect(window.location.search).toBe("?tab=info");
    expect(screen.getByLabelText("Kode organisasi")).toHaveValue("acme");
  });

  it("falls back to anggota for an unknown tab", async () => {
    renderOrg(acme, "ghost");
    expect(await screen.findByRole("tab", { name: "Anggota" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
  });

  it("shows the setup card while apps or members are missing, and not afterwards", async () => {
    const { unmount } = renderOrg({ ...acme, memberCount: 0, enabledAppCount: 1 });
    expect(await screen.findByText(SETUP)).toBeInTheDocument();
    expect(screen.getByText("Aplikasi dipilih")).toBeInTheDocument();
    expect(screen.getByText("Belum ada anggota")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pilih aplikasi" })).not.toBeInTheDocument();
    unmount();
    const second = renderOrg({ ...acme, memberCount: 1, enabledAppCount: 0 });
    expect(await screen.findByText("Belum ada aplikasi")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Pilih aplikasi" }));
    expect(window.location.search).toBe("?tab=aplikasi");
    second.unmount();
    renderOrg();
    await screen.findByRole("heading", { level: 1, name: "Acme" });
    expect(screen.queryByText(SETUP)).not.toBeInTheDocument();
  });

  it("opens 'Tambah orang' from the setup card", async () => {
    renderOrg({ ...acme, memberCount: 0 }, "info");
    const card = (await screen.findByText(SETUP)).closest("section") as HTMLElement;
    await userEvent.click(within(card).getByRole("button", { name: "Tambah orang" }));
    expect(await screen.findByRole("dialog", { name: "Tambah orang" })).toBeInTheDocument();
    expect(window.location.search).toBe("?tab=anggota&modal=add");
  });

  it("lists Monexa Admin apart as 'Klien boleh mengelola anggotanya sendiri'", async () => {
    actions.listOrgAppsAction.mockResolvedValue(
      ok([
        { appId: "a0", clientId: "monexa-admin", name: "Admin", isActive: true, enabled: false },
        ...apps,
      ])
    );
    actions.setOrgAppAction.mockResolvedValue(
      ok({ orgId: "o1", appId: "a0", enabled: true, revokedGrants: 0 })
    );
    renderOrg(acme, "aplikasi");
    const list = await screen.findByRole("list", { name: "Aplikasi" });
    expect(within(list).getAllByRole("switch")).toHaveLength(3);
    await userEvent.click(
      screen.getByRole("switch", { name: "Klien boleh mengelola anggotanya sendiri" })
    );
    await waitFor(() => expect(actions.setOrgAppAction).toHaveBeenCalledWith("o1", "a0", true));
  });

  it("warns about the old code when the kode organisasi changes", async () => {
    renderOrg(acme, "info");
    const warning = "Aplikasi yang memakai kode lama perlu diperbarui.";
    await userEvent.type(await screen.findByLabelText("Nama"), "x");
    expect(screen.queryByText(warning)).not.toBeInTheDocument();
    expect(screen.getByText("AUTH_ORG_HINT=acme")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Kode organisasi"), "x");
    expect(screen.getByText(warning)).toBeInTheDocument();
  });

  it("says members cannot sign in when the organization is inactive", async () => {
    renderOrg(beta, "info");
    expect(
      await screen.findByText(
        "Organisasi ini nonaktif. Anggotanya tidak bisa masuk sampai diaktifkan lagi."
      )
    ).toBeInTheDocument();
    actions.setOrgActiveAction.mockResolvedValue(ok({ ...beta, isActive: true }));
    await userEvent.click(screen.getByRole("button", { name: "Aktifkan organisasi" }));
    await waitFor(() => expect(actions.setOrgActiveAction).toHaveBeenCalledWith("o2", true));
  });

  it("confirms before deactivating from the Info tab", async () => {
    actions.setOrgActiveAction.mockResolvedValue(ok({ ...acme, isActive: false }));
    renderOrg(acme, "info");
    await userEvent.click(await screen.findByRole("button", { name: "Nonaktifkan organisasi" }));
    const dialog = await screen.findByRole("dialog");
    expect(actions.setOrgActiveAction).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() => expect(actions.setOrgActiveAction).toHaveBeenCalledWith("o1", false));
  });

  it.each([404, 400])(
    "shows 'Organisasi tidak ditemukan' with a link back on %s",
    async (status) => {
      renderOrg();
      actions.getOrgAction.mockReset();
      actions.getOrgAction.mockResolvedValue({ ok: false, error: { message: "x", status } });
      renderWithProviders(<OrgPage id="ghost" />);
      expect(await screen.findByText("Organisasi tidak ditemukan")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Kembali ke Organisasi" })).toHaveAttribute(
        "href",
        "/orgs"
      );
    }
  );

  it("shows another load error as it is", async () => {
    actions.getOrgAction.mockResolvedValue(fail("Server sibuk"));
    renderWithProviders(<OrgPage id="o1" />);
    expect(await screen.findByText("Server sibuk")).toBeInTheDocument();
  });

  it("keeps the header and other tabs when one tab fails", async () => {
    memberActions.listMembersAction.mockResolvedValue(fail("Gagal memuat anggota"));
    renderOrg();
    expect(await screen.findByText("Gagal memuat anggota")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Acme" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Aplikasi" }));
    expect(await screen.findByText("Billing")).toBeInTheDocument();
  });

  it("updates the sign-in preview while the colour is edited", async () => {
    renderOrg({ ...beta, theme: THEME }, "tampilan");
    const preview = await screen.findByTestId("login-preview");
    expect(preview.style.getPropertyValue("--brand")).toBe("#0097b2");
    expect(within(preview).getByText("Monexa")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox", { name: "Warna utama" }), "#FDE047");
    expect(preview.style.getPropertyValue("--brand")).toBe("#857422");
    expect(within(preview).getByText("Beta")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Tampil untuk orang yang pernah masuk ke organisasi ini di browser yang sama. Login pertama memakai tampilan Monexa."
      )
    ).toBeInTheDocument();
  });

  it("has no theme form while the API sends none", async () => {
    renderOrg(beta, "tampilan");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    expect(screen.queryByText("Tema aplikasi")).not.toBeInTheDocument();
  });

  it("sets an org's theme in its own tab", async () => {
    actions.saveOrgThemeAction.mockResolvedValue(ok({ mode: "dark", heroColor: null }));
    renderOrg({ ...acme, theme: THEME }, "tampilan");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    await userEvent.click(screen.getByRole("radio", { name: "Gelap" }));
    await userEvent.click(
      within(screen.getByRole("region", { name: "Tema aplikasi" })).getByRole("button", {
        name: "Simpan",
      })
    );
    await waitFor(() =>
      expect(actions.saveOrgThemeAction).toHaveBeenCalledWith("o1", {
        mode: "dark",
        heroColor: null,
      })
    );
  });

  it("sends only the changed name on the Info tab", async () => {
    actions.updateOrgAction.mockResolvedValue(ok({ ...acme, name: "Acme Baru" }));
    renderOrg(acme, "info");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    const name = screen.getByLabelText("Nama");
    await userEvent.clear(name);
    await userEvent.type(name, "Acme Baru");
    await userEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateOrgAction).toHaveBeenCalledWith("o1", { name: "Acme Baru" })
    );
  });

  it("sends only the changed slug on the Info tab", async () => {
    actions.updateOrgAction.mockResolvedValue(ok({ ...acme, slug: "acme-baru" }));
    renderOrg(acme, "info");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    const slug = screen.getByLabelText("Kode organisasi");
    await userEvent.clear(slug);
    await userEvent.type(slug, "acme-baru");
    await userEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateOrgAction).toHaveBeenCalledWith("o1", { slug: "acme-baru" })
    );
  });

  it("refreshes the shell and the org switcher after renaming the ACTIVE org", async () => {
    const invalidate = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    actions.updateOrgAction.mockResolvedValue(ok({ ...acme, name: "Acme Baru" }));
    renderOrg(acme, "info", "o1");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    const name = screen.getByLabelText("Nama");
    await userEvent.clear(name);
    await userEvent.type(name, "Acme Baru");
    await userEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(useRouter().refresh).toHaveBeenCalled());
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["switcher-orgs"] });
    invalidate.mockRestore();
  });

  it("does not refresh the shell after renaming another org", async () => {
    actions.updateOrgAction.mockResolvedValue(ok({ ...acme, name: "Acme Baru" }));
    renderOrg(acme, "info", "o2");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    const name = screen.getByLabelText("Nama");
    await userEvent.clear(name);
    await userEvent.type(name, "Acme Baru");
    await userEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(actions.updateOrgAction).toHaveBeenCalled());
    await screen.findByText("Organisasi disimpan.");
    expect(useRouter().refresh).not.toHaveBeenCalled();
  });

  it("enables an app from the Aplikasi tab and labels an inactive app", async () => {
    actions.setOrgAppAction.mockResolvedValue(
      ok({ orgId: "o1", appId: "a2", enabled: true, revokedGrants: 0 })
    );
    renderOrg(acme, "aplikasi");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    expect(await screen.findByText("Billing")).toBeInTheDocument();
    expect(screen.getByText("Aplikasi nonaktif")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Billing" })).toBeChecked();
    await userEvent.click(screen.getByRole("switch", { name: "Reports" }));
    await waitFor(() => expect(actions.setOrgAppAction).toHaveBeenCalledWith("o1", "a2", true));
  });

  it("confirms before disabling an app", async () => {
    actions.setOrgAppAction.mockResolvedValue(
      ok({ orgId: "o1", appId: "a1", enabled: false, revokedGrants: 2 })
    );
    renderOrg(acme, "aplikasi");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    await userEvent.click(await screen.findByRole("switch", { name: "Billing" }));
    expect(
      await screen.findByText("Semua anggota organisasi ini langsung keluar dari aplikasi ini.")
    ).toBeInTheDocument();
    expect(actions.setOrgAppAction).not.toHaveBeenCalled();
    const confirm = screen.getAllByRole("dialog").at(-1) as HTMLElement;
    await userEvent.click(within(confirm).getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() => expect(actions.setOrgAppAction).toHaveBeenCalledWith("o1", "a1", false));
  });

  it("surfaces an apps load error", async () => {
    actions.listOrgAppsAction.mockResolvedValue(fail("Gagal memuat aplikasi"));
    renderOrg(acme, "aplikasi");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    expect(await screen.findByText("Gagal memuat aplikasi")).toBeInTheDocument();
  });

  it("reuses the logo uploader on the Logo tab", async () => {
    actions.removeOrgLogoAction.mockResolvedValue(ok(null));
    renderOrg(acme, "tampilan");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    expect(await screen.findByRole("img", { name: "Logo saat ini" })).toHaveAttribute(
      "src",
      acme.logoUrl
    );
    await userEvent.click(screen.getByRole("button", { name: "Hapus logo" }));
    const confirm = screen.getAllByRole("dialog").at(-1) as HTMLElement;
    await userEvent.click(within(confirm).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(actions.removeOrgLogoAction).toHaveBeenCalledWith("o1", "default"));
    expect(actions.removeOrgLogoAction).not.toHaveBeenCalledWith("o1", "dark");
  });

  it("shows two stacked logo slots and removes the white logo independently", async () => {
    actions.removeOrgLogoAction.mockResolvedValue(ok(null));
    renderOrg(acme, "tampilan");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    expect(await screen.findByRole("img", { name: "Logo versi putih saat ini" })).toHaveAttribute(
      "src",
      acme.logoDarkUrl
    );
    expect(screen.getByTestId("logo-dark-dropzone")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Hapus logo versi putih" }));
    const confirm = screen.getAllByRole("dialog").at(-1) as HTMLElement;
    expect(within(confirm).getByText("Hapus logo versi putih?")).toBeInTheDocument();
    await userEvent.click(within(confirm).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(actions.removeOrgLogoAction).toHaveBeenCalledWith("o1", "dark"));
    expect(actions.removeOrgLogoAction).toHaveBeenCalledTimes(1);
  });

  it("uploads the white logo with variant dark", async () => {
    actions.uploadOrgLogoAction.mockResolvedValue(ok({ etag: "e3", updatedAt: "t" }));
    renderOrg(beta, "tampilan");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    const group = within(
      await screen.findByRole("group", { name: "Logo versi putih (latar gelap)" })
    );
    const input = group.getByTestId("logo-dark-dropzone-input");
    await userEvent.upload(input, new File(["x"], "w.png", { type: "image/png" }), {
      applyAccept: false,
    });
    await userEvent.click(await group.findByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(actions.uploadOrgLogoAction).toHaveBeenCalled());
    expect(actions.uploadOrgLogoAction.mock.calls[0][0]).toBe("o2");
    expect(actions.uploadOrgLogoAction.mock.calls[0][2]).toBe("dark");
  });

  it("uploads a logo for the org", async () => {
    actions.uploadOrgLogoAction.mockResolvedValue(ok({ etag: "e2", updatedAt: "t" }));
    renderOrg(beta, "tampilan");
    await screen.findByRole("tablist", { name: "Detail organisasi" });
    const light = within(await screen.findByRole("group", { name: "Logo (latar terang)" }));
    const input = light.getByTestId("logo-dropzone-input");
    await userEvent.upload(input, new File(["x"], "l.png", { type: "image/png" }), {
      applyAccept: false,
    });
    await userEvent.click(await light.findByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(actions.uploadOrgLogoAction).toHaveBeenCalled());
    const [id, fd, variant] = actions.uploadOrgLogoAction.mock.calls[0] as [
      string,
      FormData,
      string,
    ];
    expect(id).toBe("o2");
    expect(variant).toBe("default");
    expect((fd.get("file") as File).name).toBe("l.png");
  });
});

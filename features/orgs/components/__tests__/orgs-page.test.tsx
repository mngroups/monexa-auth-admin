import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActiveOrgProvider } from "@/features/admin-shared/hooks/use-active-org";
import { renderWithProviders } from "@/test-utils/render";

const mobile = vi.hoisted(() => ({ value: false }));
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile.value,
}));

const actions = vi.hoisted(() => ({
  listOrgsAction: vi.fn(),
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

const { OrgsPage } = await import("../orgs-page");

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
const apps = [
  { appId: "a1", clientId: "c1", name: "Billing", isActive: true, enabled: true },
  { appId: "a2", clientId: "c2", name: "Reports", isActive: true, enabled: false },
  { appId: "a3", clientId: "c3", name: "Legacy", isActive: false, enabled: false },
];

function renderPage(activeOrgId = "platform") {
  return renderWithProviders(
    <ActiveOrgProvider orgId={activeOrgId}>
      <OrgsPage />
    </ActiveOrgProvider>
  );
}

async function openMenu(name: string) {
  await userEvent.click(await screen.findByRole("button", { name: `Aksi untuk ${name}` }));
}

describe("OrgsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile.value = false;
    actions.listOrgsAction.mockResolvedValue(
      ok({ items: [acme, beta], page: 1, pageSize: 10, total: 2 })
    );
    actions.listOrgAppsAction.mockResolvedValue(ok(apps));
  });

  it("shows a skeleton, then name, slug, status and a logo thumbnail when set", async () => {
    renderPage();
    expect(screen.getByTestId("orgs-skeleton")).toBeInTheDocument();
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("acme")).toBeInTheDocument();
    expect(screen.getByText("Aktif")).toBeInTheDocument();
    expect(screen.getByText("Nonaktif")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Logo Acme" })).toHaveAttribute("src", acme.logoUrl);
    expect(screen.queryByRole("img", { name: "Logo Beta" })).not.toBeInTheDocument();
  });

  it("searches, pages, and shows the mobile cards", async () => {
    renderPage();
    await screen.findByText("Acme");
    await userEvent.type(screen.getByRole("searchbox", { name: "Cari organisasi" }), "ac");
    await waitFor(() =>
      expect(actions.listOrgsAction).toHaveBeenLastCalledWith({ page: 1, pageSize: 10, q: "ac" })
    );
  });

  it("renders the mobile card list on mobile", async () => {
    mobile.value = true;
    renderPage();
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("surfaces a load error", async () => {
    actions.listOrgsAction.mockResolvedValue(fail("Gagal memuat organisasi"));
    renderPage();
    expect(await screen.findByText("Gagal memuat organisasi")).toBeInTheDocument();
  });

  it("validates the slug client-side before creating", async () => {
    renderPage();
    await screen.findByText("Acme");
    await userEvent.click(screen.getByRole("button", { name: "Tambah organisasi" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Nama"), "Baru");
    await userEvent.type(within(dialog).getByLabelText("Kode organisasi"), "Bad Slug");
    expect(await within(dialog).findByText(/Kode organisasi hanya boleh/)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Simpan" })).toBeDisabled();
    expect(actions.createOrgAction).not.toHaveBeenCalled();
  });

  it("creates an org", async () => {
    actions.createOrgAction.mockResolvedValue(ok(acme));
    renderPage();
    await screen.findByText("Acme");
    await userEvent.click(screen.getByRole("button", { name: "Tambah organisasi" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Nama"), "Baru");
    await userEvent.type(within(dialog).getByLabelText("Kode organisasi"), "baru-1");
    await userEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.createOrgAction).toHaveBeenCalledWith({ slug: "baru-1", name: "Baru" })
    );
    await waitFor(() =>
      expect(document.querySelector('[role="dialog"][data-state="open"]')).toBeNull()
    );
  });

  it("shows the BE conflict message and keeps the form open", async () => {
    actions.createOrgAction.mockResolvedValue(fail("Kode organisasi sudah dipakai"));
    renderPage();
    await screen.findByText("Acme");
    await userEvent.click(screen.getByRole("button", { name: "Tambah organisasi" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Nama"), "Baru");
    await userEvent.type(within(dialog).getByLabelText("Kode organisasi"), "acme");
    await userEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));
    expect(await screen.findByText("Kode organisasi sudah dipakai")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("confirms before deactivating, then deactivates", async () => {
    actions.setOrgActiveAction.mockResolvedValue(ok({ ...acme, isActive: false }));
    renderPage();
    await openMenu("Acme");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Nonaktifkan" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Nonaktifkan Acme\?/)).toBeInTheDocument();
    expect(actions.setOrgActiveAction).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() => expect(actions.setOrgActiveAction).toHaveBeenCalledWith("o1", false));
  });

  it("activates without confirming", async () => {
    actions.setOrgActiveAction.mockResolvedValue(ok({ ...beta, isActive: true }));
    renderPage();
    await openMenu("Beta");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Aktifkan" }));
    await waitFor(() => expect(actions.setOrgActiveAction).toHaveBeenCalledWith("o2", true));
  });

  it("lists member and app counts, with a 'Lihat detail' link to /orgs/<id>", async () => {
    actions.listOrgsAction.mockResolvedValue(
      ok({
        items: [
          { ...acme, memberCount: 12, enabledAppCount: 2 },
          { ...beta, memberCount: 0, enabledAppCount: 0 },
        ],
        page: 1,
        pageSize: 10,
        total: 2,
      })
    );
    renderPage();
    const row = (await screen.findByText("Acme")).closest("tr") as HTMLElement;
    expect(within(row).getByRole("cell", { name: "12" })).toBeInTheDocument();
    expect(within(row).getByRole("cell", { name: "2" })).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Lihat detail" })).toHaveAttribute(
      "href",
      "/orgs/o1"
    );
    const empty = screen.getByText("Beta").closest("tr") as HTMLElement;
    expect(within(empty).getByText("Belum ada anggota")).toBeInTheDocument();
    expect(within(empty).getByText("Belum ada aplikasi")).toBeInTheDocument();
    expect(within(row).queryByText(/Belum ada/)).not.toBeInTheDocument();
  });

  it("redirects ?modal=detail&target=<id> to /orgs/<id>", async () => {
    const { redirect } = await import("next/navigation");
    const { default: Page } = await import("@/app/(protected)/orgs/page");
    await Page({ searchParams: Promise.resolve({ modal: "detail", target: "o/1" }) });
    expect(redirect).toHaveBeenCalledWith("/orgs/o%2F1");
    vi.mocked(redirect).mockClear();
    await Page({ searchParams: Promise.resolve({}) });
    expect(redirect).not.toHaveBeenCalled();
  });
});

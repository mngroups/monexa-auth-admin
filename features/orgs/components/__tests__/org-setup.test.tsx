import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const actions = vi.hoisted(() => ({
  createOrgAction: vi.fn(),
  getOrgAction: vi.fn(),
  listOrgAppsAction: vi.fn(),
  setOrgAppAction: vi.fn(),
}));
vi.mock("../../actions/orgs.actions", () => actions);
const memberActions = vi.hoisted(() => ({
  listOrgRolesAction: vi.fn(),
  lookupMemberAction: vi.fn(),
  addMemberAction: vi.fn(),
}));
vi.mock("@/features/members/actions/members.actions", () => memberActions);

const { OrgCreateStep } = await import("../org-create-step");
const { OrgSetup } = await import("../org-setup");

const ok = <T,>(data: T) => ({ ok: true as const, data });
const org = { id: "o1", slug: "toko-maju", name: "Toko Maju", isActive: true };
const app = { appId: "a1", clientId: "c1", name: "Commerce", isActive: true, enabled: false };
const PASSWORD = "Gen-Pass-123456";

describe("OrgCreateStep", () => {
  beforeEach(() => vi.clearAllMocks());

  const name = () => screen.getByLabelText("Nama organisasi");
  const code = () => screen.getByLabelText("Kode organisasi");

  it("fills the code from the name until it is edited by hand", async () => {
    renderWithProviders(<OrgCreateStep />);
    await userEvent.type(name(), "Toko Maju");
    expect(code()).toHaveValue("toko-maju");
    await userEvent.type(code(), "-2");
    await userEvent.type(name(), " Jaya");
    expect(code()).toHaveValue("toko-maju-2");
  });

  it("refuses an invalid code before creating", async () => {
    renderWithProviders(<OrgCreateStep />);
    await userEvent.type(name(), "Toko");
    await userEvent.type(code(), " Bad");
    expect(await screen.findByText(/Kode organisasi hanya boleh/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeDisabled();
  });

  it("refuses a name longer than the server takes", async () => {
    renderWithProviders(<OrgCreateStep />);
    await userEvent.click(name());
    await userEvent.paste("a".repeat(121));
    expect(await screen.findByText("Nama maksimal 120 karakter")).toBeInTheDocument();
  });

  it("shows a taken code beside its field and keeps the form", async () => {
    actions.createOrgAction.mockResolvedValue({
      ok: false,
      error: { message: "Kode organisasi sudah dipakai", status: 409 },
    });
    renderWithProviders(<OrgCreateStep />);
    await userEvent.type(name(), "Toko Maju");
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    const message = await screen.findByText("Kode organisasi sudah dipakai");
    expect(message.parentElement).toContainElement(code());
    expect(name()).toHaveValue("Toko Maju");
    expect(useRouter().replace).not.toHaveBeenCalled();
    await userEvent.type(code(), "-2");
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeEnabled();
  });

  it("toasts any other failure and can be tried again", async () => {
    actions.createOrgAction.mockResolvedValue({
      ok: false,
      error: { message: "Server sibuk", status: 500 },
    });
    renderWithProviders(<OrgCreateStep />);
    await userEvent.type(name(), "Toko Maju");
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(await screen.findByText("Server sibuk")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeEnabled();
  });

  it("creates one organization on a double click, then replaces the URL with /orgs/<id>/setup?step=aplikasi", async () => {
    actions.createOrgAction.mockResolvedValue(ok(org));
    renderWithProviders(<OrgCreateStep />);
    await userEvent.type(name(), "Toko Maju");
    const button = screen.getByRole("button", { name: "Lanjut" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() =>
      expect(useRouter().replace).toHaveBeenCalledWith("/orgs/o1/setup?step=aplikasi")
    );
    expect(actions.createOrgAction).toHaveBeenCalledTimes(1);
    expect(actions.createOrgAction).toHaveBeenCalledWith({ name: "Toko Maju", slug: "toko-maju" });
  });
});

describe("OrgSetup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getOrgAction.mockResolvedValue(ok(org));
    actions.listOrgAppsAction.mockResolvedValue(ok([app]));
    memberActions.listOrgRolesAction.mockResolvedValue(ok([]));
  });

  const open = (step: string) => {
    window.history.replaceState(null, "", `/?step=${step}`);
    renderWithProviders(<OrgSetup id="o1" />);
  };

  it("skips each step with 'Lewati' and ends on /orgs/<id>", async () => {
    open("aplikasi");
    expect(await screen.findByRole("switch", { name: "Commerce" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lewati" }));
    expect(window.location.search).toBe("?step=orang");
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lewati" }));
    expect(useRouter().replace).toHaveBeenCalledWith("/orgs/o1");
  });

  it("offers 'Lanjut' once an app is on", async () => {
    actions.listOrgAppsAction.mockResolvedValue(ok([{ ...app, enabled: true }]));
    open("aplikasi");
    await userEvent.click(await screen.findByRole("button", { name: "Lanjut" }));
    expect(window.location.search).toBe("?step=orang");
  });

  it("opens the step in the URL after a refresh", async () => {
    open("orang");
    expect(await screen.findByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Toko Maju" })).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("leads back to the apps when none is on", async () => {
    open("orang");
    const note = await screen.findByText(/Belum ada aplikasi yang dipakai/);
    await userEvent.click(
      within(note.closest("div") as HTMLElement).getByRole("button", { name: "Pilih aplikasi" })
    );
    expect(window.location.search).toBe("?step=aplikasi");
  });

  it("shows the first person's temporary password before leaving", async () => {
    memberActions.lookupMemberAction.mockResolvedValue(ok({ status: "new" }));
    memberActions.addMemberAction.mockResolvedValue(
      ok({ member: { userId: "u9" }, created: true, temporaryPassword: PASSWORD })
    );
    open("orang");
    await userEvent.type(await screen.findByLabelText("Email"), "baru@x.id");
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    await userEvent.type(await screen.findByLabelText("Nama"), "Baru");
    await userEvent.click(screen.getByRole("button", { name: "Tambahkan" }));
    expect(await screen.findByDisplayValue(PASSWORD)).toBeInTheDocument();
    expect(useRouter().replace).not.toHaveBeenCalled();
    expect(memberActions.addMemberAction.mock.calls[0]?.[0]).toEqual({ kind: "org", orgId: "o1" });
    await userEvent.click(screen.getByRole("button", { name: "Selesai" }));
    expect(useRouter().replace).toHaveBeenCalledWith("/orgs/o1");
  });

  it("leaves at once for someone who already has an account", async () => {
    memberActions.lookupMemberAction.mockResolvedValue(ok({ status: "existing" }));
    memberActions.addMemberAction.mockResolvedValue(
      ok({ member: { userId: "u9" }, created: false, temporaryPassword: null })
    );
    open("orang");
    await userEvent.type(await screen.findByLabelText("Email"), "lama@x.id");
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    await userEvent.click(await screen.findByRole("button", { name: "Tambahkan" }));
    await waitFor(() => expect(useRouter().replace).toHaveBeenCalledWith("/orgs/o1"));
  });

  it("says when the organization does not exist", async () => {
    actions.getOrgAction.mockResolvedValue({ ok: false, error: { message: "x", status: 404 } });
    open("aplikasi");
    expect(await screen.findByText("Organisasi tidak ditemukan")).toBeInTheDocument();
  });
});

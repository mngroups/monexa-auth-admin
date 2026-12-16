import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ADMIN_PERMISSIONS } from "@/lib/permissions/admin";
import { renderWithProviders } from "@/test-utils/render";

const actions = vi.hoisted(() => ({
  lookupMemberAction: vi.fn(),
  addMemberAction: vi.fn(),
  listOrgRolesAction: vi.fn(),
}));
vi.mock("../../actions/members.actions", () => actions);
const orgActions = vi.hoisted(() => ({ listOrgAppsAction: vi.fn() }));
vi.mock("@/features/orgs/actions/orgs.actions", () => orgActions);

const { AddPersonForm } = await import("../add-person-form");

const ok = <T,>(data: T) => ({ ok: true as const, data });
const fail = (message: string, reason?: string, status = 409) => ({
  ok: false as const,
  error: { message, status, data: reason ? { reason } : undefined },
});

const SCOPE = { kind: "org", orgId: "o1" } as const;
const NO_ACCESS = "Orang ini belum bisa melakukan apa pun sampai diberi akses.";
const EXISTING = "Orang ini sudah punya akun Monexa. Password-nya tidak berubah.";

function renderForm(permissions: string[] = [ADMIN_PERMISSIONS.platformAll]) {
  const onDone = vi.fn();
  const onSecret = vi.fn();
  const onShowMember = vi.fn();
  renderWithProviders(
    <PermissionsProvider permissions={permissions}>
      <AddPersonForm
        scope={SCOPE}
        onDone={onDone}
        onSecret={onSecret}
        onShowMember={onShowMember}
      />
    </PermissionsProvider>
  );
  return { onDone, onSecret, onShowMember };
}

async function lookUp(status: string, email = "baru@x.id") {
  actions.lookupMemberAction.mockResolvedValue(ok({ status }));
  await userEvent.type(screen.getByLabelText("Email"), email);
  await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
}
const submit = () => userEvent.click(screen.getByRole("button", { name: "Tambahkan" }));

describe("AddPersonForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.listOrgRolesAction.mockResolvedValue(
      ok([
        { id: "r1", name: "Admin", description: "Kelola produk", appId: "a1", appName: "Commerce" },
        { id: "r2", name: "Staf", description: null, appId: "a1", appName: "Commerce" },
      ])
    );
    orgActions.listOrgAppsAction.mockResolvedValue(
      ok([{ appId: "a1", clientId: "commerce", name: "Commerce", isActive: true, enabled: true }])
    );
  });

  it("asks for a name only when the email is new", async () => {
    renderForm();
    expect(screen.queryByLabelText("Nama")).not.toBeInTheDocument();
    await lookUp("new");
    expect(await screen.findByLabelText("Nama")).toBeInTheDocument();
    expect(screen.getByLabelText("Username (opsional)")).toBeInTheDocument();
    expect(actions.lookupMemberAction).toHaveBeenCalledWith(SCOPE, "baru@x.id");
  });

  it.each([
    ["Budi Santoso", "Username hanya boleh huruf, angka, titik, garis bawah, dan tanda hubung"],
    ["al", "Username minimal 3 karakter"],
  ])("says at its field what is wrong with the username %j", async (typed, message) => {
    renderForm();
    await lookUp("new");
    await userEvent.type(await screen.findByLabelText("Nama"), "Budi");
    const username = screen.getByLabelText("Username (opsional)");
    await userEvent.type(username, typed);
    expect((await screen.findByText(message)).parentElement).toContainElement(username);
    expect(actions.addMemberAction).not.toHaveBeenCalled();
  });

  it("refuses a name longer than the server takes", async () => {
    renderForm();
    await lookUp("new");
    await userEvent.click(await screen.findByLabelText("Nama"));
    await userEvent.paste("a".repeat(121));
    expect(await screen.findByText("Nama maksimal 120 karakter")).toBeInTheDocument();
  });

  it("adds a new account with its access and hands over the password", async () => {
    actions.addMemberAction.mockResolvedValue(
      ok({ member: { userId: "u9" }, created: true, temporaryPassword: "Gen-Pass-123456" })
    );
    const { onDone, onSecret } = renderForm();
    await lookUp("new");
    await userEvent.type(await screen.findByLabelText("Nama"), "Baru");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Staf" }));
    await submit();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith({ created: true }));
    expect(actions.addMemberAction).toHaveBeenCalledWith(SCOPE, {
      email: "baru@x.id",
      name: "Baru",
      username: "",
      roleIds: ["r2"],
    });
    expect(onSecret).toHaveBeenCalledWith("Gen-Pass-123456");
  });

  it("says the password stays the same for an existing account, and shows none afterwards", async () => {
    actions.addMemberAction.mockResolvedValue(
      ok({ member: { userId: "u9" }, created: false, temporaryPassword: null })
    );
    const { onDone, onSecret } = renderForm();
    await lookUp("existing");
    expect(await screen.findByText(EXISTING)).toBeInTheDocument();
    expect(screen.queryByLabelText("Nama")).not.toBeInTheDocument();
    await submit();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith({ created: false }));
    expect(actions.addMemberAction).toHaveBeenCalledWith(SCOPE, {
      email: "baru@x.id",
      roleIds: [],
    });
    expect(onSecret).not.toHaveBeenCalled();
  });

  it("stops on an existing member and can show them in the list", async () => {
    const { onShowMember } = renderForm();
    await lookUp("member", "budi@x.id");
    expect(await screen.findByText("Sudah menjadi anggota organisasi ini.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tambahkan" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lihat di daftar" }));
    expect(onShowMember).toHaveBeenCalledWith("budi@x.id");
  });

  it("hides access for yourself", async () => {
    actions.addMemberAction.mockResolvedValue(
      ok({ member: { userId: "u1" }, created: false, temporaryPassword: null })
    );
    renderForm();
    await lookUp("self");
    expect(
      await screen.findByText("Ini akun Anda. Akses Anda harus diatur oleh admin lain.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Commerce")).not.toBeInTheDocument();
    await submit();
    expect(actions.addMemberAction).toHaveBeenCalledWith(SCOPE, {
      email: "baru@x.id",
      roleIds: [],
    });
  });

  it("hides access without org.role:assign and never asks for the roles", async () => {
    renderForm([ADMIN_PERMISSIONS.memberManage]);
    await lookUp("existing");
    await screen.findByText(EXISTING);
    expect(screen.queryByText("Akses")).not.toBeInTheDocument();
    expect(actions.listOrgRolesAction).not.toHaveBeenCalled();
  });

  it("puts a taken username beside its field and keeps what was typed", async () => {
    actions.addMemberAction.mockResolvedValue(fail("Username sudah dipakai.", "username_taken"));
    const { onDone } = renderForm();
    await lookUp("new");
    await userEvent.type(await screen.findByLabelText("Nama"), "Baru");
    await userEvent.type(screen.getByLabelText("Username (opsional)"), "budi");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Admin" }));
    await submit();
    const message = await screen.findByText("Username sudah dipakai.");
    expect(message.parentElement).toContainElement(screen.getByLabelText("Username (opsional)"));
    expect(screen.getByLabelText("Nama")).toHaveValue("Baru");
    expect(screen.getByRole("checkbox", { name: "Admin" })).toBeChecked();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("treats someone added in the meantime as an existing member", async () => {
    actions.addMemberAction.mockResolvedValue(fail("Sudah anggota", "member_exists"));
    renderForm();
    await lookUp("existing");
    await screen.findByText(EXISTING);
    await submit();
    expect(await screen.findByText("Sudah menjadi anggota organisasi ini.")).toBeInTheDocument();
  });

  it("returns to the email step when the email is edited", async () => {
    renderForm();
    await lookUp("new");
    await screen.findByLabelText("Nama");
    await userEvent.type(screen.getByLabelText("Email"), "x");
    expect(screen.queryByLabelText("Nama")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeInTheDocument();
  });

  it("ignores an answer for an email that was edited while it was looked up", async () => {
    let answer!: (value: unknown) => void;
    actions.lookupMemberAction.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderForm();
    await userEvent.type(screen.getByLabelText("Email"), "a@x.id");
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    await userEvent.type(screen.getByLabelText("Email"), "n");
    answer(ok({ status: "existing" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Lanjut" })).toBeEnabled());
    expect(screen.queryByText(EXISTING)).not.toBeInTheDocument();
  });

  it("stays on the email step when the lookup fails", async () => {
    actions.lookupMemberAction.mockResolvedValue(
      fail("Terlalu banyak percobaan. Coba lagi sebentar.", undefined, 429)
    );
    renderForm();
    await userEvent.type(screen.getByLabelText("Email"), "baru@x.id");
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(
      await screen.findByText("Terlalu banyak percobaan. Coba lagi sebentar.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("baru@x.id");
  });

  it("warns when no access is chosen", async () => {
    renderForm();
    await lookUp("existing");
    expect(await screen.findByText(NO_ACCESS)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("checkbox", { name: "Admin" }));
    expect(screen.queryByText(NO_ACCESS)).not.toBeInTheDocument();
  });
});

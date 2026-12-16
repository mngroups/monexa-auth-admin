import { PermissionsProvider } from "@mono/auth/react";
import type { AppShellProps } from "@mono/ui";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ADMIN_PERMISSIONS } from "@/lib/permissions/admin";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";

const logout = vi.fn();
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ login: vi.fn(), isLoggingIn: false, logout, isLoggingOut: false }),
}));
let pathname = "/members";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => pathname,
}));
vi.mock("../org-switcher", () => ({
  AppLogo: () => null,
  AppMark: () => null,
  OrgSwitcher: ({ org }: { org: { name: string } | null }) => <span>switcher:{org?.name}</span>,
}));
vi.mock("@mono/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mono/ui")>();
  return {
    ...actual,
    AppShell: ({
      menu,
      bottomNav,
      brand,
      onLogout,
      onOpenChange,
      pathname,
      children,
    }: AppShellProps) => (
      <div data-pathname={pathname}>
        {brand}
        <nav aria-label="Menu">
          {menu.map((item) => (
            <span key={item.label}>{item.label}</span>
          ))}
        </nav>
        <nav aria-label="Navigasi mobile">
          {bottomNav?.map((item) => (
            <span key={item.href}>{item.label}</span>
          ))}
        </nav>
        <button type="button" onClick={onLogout}>
          Keluar
        </button>
        <button type="button" onClick={() => onOpenChange?.(false)}>
          Ciutkan sidebar
        </button>
        {children}
      </div>
    ),
  };
});

const { AppShell } = await import("../app-shell");

function renderShell(permissions: string[] | null) {
  return render(
    <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
      <AppShell
        defaultOpen
        userName="budi"
        permissions={permissions}
        org={{ id: "o1", name: "PT A" }}
        orgCount={2}
      >
        <p>page</p>
      </AppShell>
    </PermissionsProvider>
  );
}

describe("AppShell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pathname = "/members";
    document.cookie = "sidebar_state=; max-age=0";
  });

  const menuLabels = () =>
    within(screen.getByRole("navigation", { name: "Menu" }))
      .queryAllByText(/./)
      .map((el) => el.textContent);

  it("renders the accessible menu, mobile tab and page", () => {
    renderShell(["org.member:manage"]);
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Navigasi mobile" })).getByText("Anggota")
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Menu" }).parentElement).toHaveAttribute(
      "data-pathname",
      "/members"
    );
  });

  it.each([[["platform:all"]], [Object.values(ADMIN_PERMISSIONS)]])(
    "gives a platform admin Organisasi, Semua akun, Aplikasi, Aktivitas, even with an org role too",
    (permissions) => {
      renderShell(permissions);
      expect(menuLabels()).toEqual([
        "Organisasi",
        "Semua akun",
        "Aplikasi",
        "Aktivitas",
        "Handbook",
      ]);
    }
  );

  it("gives an org admin only Anggota, Tampilan, Aktivitas, as permitted", () => {
    const { unmount } = renderShell([
      "org.member:manage",
      "org.branding:manage",
      "org.activity:view",
    ]);
    expect(menuLabels()).toEqual(["Anggota", "Tampilan", "Aktivitas", "Handbook"]);
    unmount();
    renderShell(["org.member:manage", "org.activity:view"]);
    expect(menuLabels()).toEqual(["Anggota", "Aktivitas", "Handbook"]);
  });

  it("hides the switcher for platform admins and keeps it for org admins", () => {
    const { unmount } = renderShell(["platform:all", "org.member:manage"]);
    expect(screen.queryByText(/switcher:/)).not.toBeInTheDocument();
    unmount();
    renderShell(["org.member:manage"]);
    expect(screen.getByText("switcher:PT A")).toBeInTheDocument();
  });

  it("offers every entry once, and the switcher, while permissions are unknown", () => {
    renderShell(null);
    expect(menuLabels()).toEqual([
      "Organisasi",
      "Semua akun",
      "Aplikasi",
      "Aktivitas",
      "Anggota",
      "Tampilan",
      "Handbook",
    ]);
    expect(screen.getByText("switcher:PT A")).toBeInTheDocument();
  });

  it("leaves only the Handbook for a user without permissions", () => {
    renderShell([]);
    expect(menuLabels()).toEqual(["Handbook"]);
  });

  it("keeps the Handbook out of the mobile tabs", () => {
    renderShell(["org.member:manage"]);
    expect(
      within(screen.getByRole("navigation", { name: "Navigasi mobile" })).queryByText("Handbook")
    ).not.toBeInTheDocument();
  });

  it("logs out", () => {
    renderShell(null);
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    expect(logout).toHaveBeenCalled();
  });

  it("persists the sidebar's open state", () => {
    renderShell(null);
    fireEvent.click(screen.getByRole("button", { name: "Ciutkan sidebar" }));
    expect(document.cookie).toContain("sidebar_state=false");
  });
});

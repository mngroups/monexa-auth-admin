import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { OrgApp } from "@/features/orgs/schema";
import type { OrgRole } from "../../schema";
import { AccessFields } from "../access-fields";

const role = (id: string, name: string, appId: string, appName: string): OrgRole => ({
  id,
  name,
  description: `Tentang ${name}`,
  appId,
  appName,
});
const roles = [
  role("r3", "Org Admin", "a0", "Monexa Admin"),
  role("r1", "Admin", "a1", "Zeta"),
  role("r2", "Staf", "a1", "Zeta"),
];
const app = (appId: string, name: string, over: Partial<OrgApp> = {}): OrgApp => ({
  appId,
  clientId: appId,
  name,
  isActive: true,
  enabled: true,
  ...over,
});

const groupNames = () =>
  screen.getAllByRole("group").map((g) => g.querySelector("legend")?.textContent);

describe("AccessFields", () => {
  it("groups roles by app with their description, the admin app last", async () => {
    const onChange = vi.fn();
    render(<AccessFields roles={roles} value={["r1"]} onChange={onChange} />);
    expect(groupNames()).toEqual(["Zeta", "Monexa Admin"]);
    expect(screen.getByRole("checkbox", { name: "Admin" })).toBeChecked();
    expect(screen.getByText("Tentang Staf")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Staf" }));
    expect(onChange).toHaveBeenCalledWith(["r1", "r2"]);
    await userEvent.click(screen.getByRole("checkbox", { name: "Admin" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("marks an app that is off platform-wide and one without roles, and leaves out disabled apps", () => {
    render(
      <AccessFields
        roles={roles}
        apps={[
          app("a0", "Admin baru", { clientId: "monexa-admin" }),
          app("a1", "Zeta", { isActive: false }),
          app("a2", "Kosong"),
          app("a3", "Tidak dipakai", { enabled: false }),
        ]}
        value={[]}
        onChange={vi.fn()}
      />
    );
    expect(groupNames()).toEqual(["Kosong", "ZetaAplikasi nonaktif", "Admin baru"]);
    expect(screen.getByText("Aplikasi ini belum punya peran.")).toBeInTheDocument();
  });

  it("says when no app is enabled, with a link to the Aplikasi tab", () => {
    render(
      <AccessFields
        roles={[]}
        apps={[]}
        value={[]}
        onChange={vi.fn()}
        appsHref="/orgs/o1?tab=aplikasi"
      />
    );
    expect(screen.getByText("Belum ada aplikasi yang dipakai organisasi ini.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pilih aplikasi" })).toHaveAttribute(
      "href",
      "/orgs/o1?tab=aplikasi"
    );
  });

  it("lists the access without checkboxes when read-only", () => {
    render(<AccessFields roles={roles} value={["r1", "r2", "r3"]} onChange={vi.fn()} readOnly />);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByText("Zeta: Admin, Staf")).toBeInTheDocument();
    expect(screen.getByText("Monexa Admin: Org Admin")).toBeInTheDocument();
  });

  it("does not claim the apps are missing when it only knows the roles", () => {
    render(<AccessFields roles={[]} value={[]} onChange={vi.fn()} />);
    expect(
      screen.getByText("Belum ada akses yang bisa dipilih untuk organisasi ini.")
    ).toBeInTheDocument();
  });
});

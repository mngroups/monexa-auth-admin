import { PermissionsProvider } from "@mono/auth/react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { HANDBOOK_SECTIONS } from "../../content/sections";
import type { HandbookSection } from "../../schema";
import { HandbookPage } from "../handbook-page";

const SECTIONS: HandbookSection[] = [
  {
    id: "satu",
    title: "Bagian satu",
    icon: BookOpen,
    href: "/boleh",
    access: "Khusus admin",
    intro: "Pengantar satu.",
    topics: [
      {
        title: "Langkah",
        description: "Deskripsi langkah.",
        steps: ["Pertama", "Kedua"],
        points: ["Poin A"],
        note: "Catatan penting.",
      },
    ],
  },
  {
    id: "dua",
    title: "Bagian dua",
    icon: BookOpen,
    href: "/dilarang",
    intro: "Pengantar dua.",
    topics: [{ title: "Tanpa isi" }],
  },
];

function renderPage(ui: ReactNode, permissions: string[] | null = ["a:view"]) {
  return render(
    <PermissionsProvider
      permissions={permissions}
      routes={{ "/boleh": ["a:view"], "/dilarang": ["b:view"] }}
    >
      {ui}
    </PermissionsProvider>
  );
}

describe("HandbookPage", () => {
  it("renders sections, topics and a table of contents", () => {
    renderPage(<HandbookPage sections={SECTIONS} subtitle="Panduan uji" />);

    expect(screen.getByRole("heading", { level: 1, name: "Handbook" })).toBeInTheDocument();
    expect(screen.getByText("Panduan uji")).toBeInTheDocument();
    const toc = screen.getByRole("navigation", { name: "Daftar isi" });
    expect(within(toc).getByRole("link", { name: "Bagian satu" })).toHaveAttribute("href", "#satu");
    expect(within(toc).getByRole("link", { name: "Bagian satu" })).toHaveAttribute(
      "aria-current",
      "location"
    );

    const first = screen.getByRole("region", { name: "Bagian satu" });
    expect(within(first).getByText("Khusus admin")).toBeInTheDocument();
    expect(within(first).getByText("Pertama")).toBeInTheDocument();
    expect(within(first).getByText("Poin A")).toBeInTheDocument();
    expect(within(first).getByText("Catatan penting.")).toBeInTheDocument();
  });

  it("links to a section's page only when the user may open it", () => {
    renderPage(<HandbookPage sections={SECTIONS} />);

    const first = screen.getByRole("region", { name: "Bagian satu" });
    expect(within(first).getByRole("link", { name: /Buka halaman/ })).toHaveAttribute(
      "href",
      "/boleh"
    );
    const second = screen.getByRole("region", { name: "Bagian dua" });
    expect(within(second).queryByRole("link", { name: /Buka halaman/ })).not.toBeInTheDocument();
  });

  it("sends a platform admin to the organizations instead of the org admin's own page", () => {
    const sections = [{ ...SECTIONS[0], platformHref: "/orgs" }] as HandbookSection[];
    const href = () => screen.getByRole("link", { name: /Buka halaman/ }).getAttribute("href");
    const { unmount } = renderPage(<HandbookPage sections={sections} />);
    expect(href()).toBe("/boleh");
    unmount();
    renderPage(<HandbookPage sections={sections} />, ["platform:all"]);
    expect(href()).toBe("/orgs");
  });

  it("filters by the search box and shows an empty state", () => {
    renderPage(<HandbookPage sections={SECTIONS} />);
    const search = screen.getByRole("searchbox", { name: "Cari panduan" });

    fireEvent.change(search, { target: { value: "pengantar dua" } });
    expect(screen.queryByRole("region", { name: "Bagian satu" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Bagian dua" })).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("Panduan tidak ditemukan")).toBeInTheDocument();
  });

  it("renders the app's own handbook by default", () => {
    renderPage(<HandbookPage />, null);
    expect(screen.getAllByRole("region")).toHaveLength(HANDBOOK_SECTIONS.length);
  });
});

describe("HANDBOOK_SECTIONS", () => {
  it("has unique anchor ids and non-empty topics", () => {
    const ids = HANDBOOK_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const section of HANDBOOK_SECTIONS) {
      expect(section.id).toMatch(/^[a-z0-9-]+$/);
      expect(section.topics.length).toBeGreaterThan(0);
    }
  });
});

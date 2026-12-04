import { BookOpen } from "lucide-react";
import { describe, expect, it } from "vitest";

import type { HandbookSection } from "../../schema";
import { filterHandbook } from "../filter-handbook";

const SECTIONS: HandbookSection[] = [
  {
    id: "anggota",
    title: "Anggota",
    icon: BookOpen,
    access: "Butuh izin kelola anggota",
    intro: "Kelola anggota organisasi.",
    topics: [
      { title: "Menambah anggota", steps: ["Tekan Tambah anggota."] },
      { title: "Reset password", points: ["Password baru tampil sekali."] },
    ],
  },
  {
    id: "file",
    title: "File",
    icon: BookOpen,
    intro: "Semua lampiran.",
    topics: [
      { title: "Unggah", description: "Seret file", note: "Maksimal 25 MB per file." },
      { title: "Unduh" },
    ],
  },
];

describe("filterHandbook", () => {
  it("returns every section for a blank query", () => {
    expect(filterHandbook(SECTIONS, "   ")).toBe(SECTIONS);
  });

  it("keeps a whole section when its heading matches", () => {
    expect(filterHandbook(SECTIONS, "KELOLA")).toEqual([SECTIONS[0]]);
  });

  it("keeps only the matching topics otherwise", () => {
    const [section] = filterHandbook(SECTIONS, "password sekali");
    expect(section?.id).toBe("anggota");
    expect(section?.topics.map((topic) => topic.title)).toEqual(["Reset password"]);
  });

  it("searches descriptions and notes, ignoring accents", () => {
    expect(filterHandbook(SECTIONS, "25 mb")[0]?.topics).toHaveLength(1);
    expect(filterHandbook(SECTIONS, "séret")[0]?.topics[0]?.title).toBe("Unggah");
  });

  it("drops sections with no match", () => {
    expect(filterHandbook(SECTIONS, "tidak ada")).toEqual([]);
  });
});

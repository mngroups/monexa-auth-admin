import type { Metadata } from "next";

import { HandbookPage } from "@/features/handbook/components/handbook-page";

export const metadata: Metadata = { title: "Handbook" };

export default function Page() {
  return (
    <HandbookPage
      subtitle="Panduan memakai Admin Console"
      searchHint="Cari panduan, mis. tambah anggota"
    />
  );
}

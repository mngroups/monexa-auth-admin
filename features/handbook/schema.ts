import type { LucideIcon } from "lucide-react";

/** One task or concept inside a handbook section. */
export type HandbookTopic = {
  title: string;
  /** Short lead-in shown above the steps or points. */
  description?: string;
  /** Numbered steps, in order. */
  steps?: string[];
  /** Unordered facts or tips. */
  points?: string[];
  /** Highlighted tip or caveat shown last. */
  note?: string;
};

/** One chapter of the handbook, usually one menu of the app. */
export type HandbookSection = {
  /** Anchor id, also used by the table of contents. Kebab-case, unique. */
  id: string;
  title: string;
  icon: LucideIcon;
  /** Route the section describes; shows "Buka halaman" when the user may open it. */
  href?: string;
  /** Where a platform admin does the same work, when that is another page. */
  platformHref?: string;
  /** Who can use it, in plain words, e.g. "Butuh izin kelola anggota". */
  access?: string;
  intro: string;
  topics: HandbookTopic[];
};

import { StatusLabel } from "@mono/ui";
import { brandTokens } from "@mono/ui/brand";
import { cn } from "@mono/utils";
import { FolderKanban, House } from "lucide-react";
import type { CSSProperties } from "react";

import type { OrgTheme } from "../schema";

/** A small app screen in the chosen theme, from the same tokens the apps use. */
export function ThemePreview({ mode, heroColor }: OrgTheme) {
  const style = heroColor ? (brandTokens(heroColor, mode) as CSSProperties) : undefined;
  return (
    <div
      role="img"
      aria-label={`Pratinjau tema ${mode === "dark" ? "gelap" : "terang"}`}
      className={cn(mode === "dark" && "dark")}
      style={style}
    >
      <div
        aria-hidden
        data-testid="theme-preview"
        className="flex min-h-52 overflow-hidden rounded-lg border bg-background text-foreground"
      >
        <div className="w-28 shrink-0 space-y-1 border-r bg-card p-2 text-xs font-medium sm:w-36">
          <p className="flex items-center gap-2 rounded-lg bg-primary px-2 py-2 text-primary-foreground">
            <House className="size-3.5" />
            Beranda
          </p>
          <p className="flex items-center gap-2 px-2 py-2">
            <FolderKanban className="size-3.5" />
            Project
          </p>
        </div>
        <div className="min-w-0 flex-1 space-y-3 p-3 sm:p-4">
          <p className="text-sm font-semibold">Project</p>
          <div className="space-y-3 rounded-lg border bg-card p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Website perusahaan</p>
              <span className="text-xs font-medium text-primary">Lihat detail</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted">
              <div className="h-full w-2/3 rounded-full bg-primary" />
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusLabel tone="success">Selesai</StatusLabel>
              <StatusLabel tone="warning">Menunggu</StatusLabel>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                3 task
              </span>
            </div>
          </div>
          <span className="inline-block rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
            Tambah project
          </span>
        </div>
      </div>
    </div>
  );
}

import type { CSSProperties } from "react";

import { signInColors } from "../helpers/sign-in-colors";

/** The sign-in page's own colours, for an organization without one. */
const MONEXA_COLORS = { brand: "#0097b2", brandDark: "#007a91" };

type LoginPreviewProps = {
  orgName: string;
  logoUrl: string | null;
  /** A valid `#rrggbb`, or null for the Monexa colours. */
  heroColor: string | null;
};

/** A small sign-in page (monexa-auth, `views/layout.eta`) as this organization's people see it. */
export function LoginPreview({ orgName, logoUrl, heroColor }: LoginPreviewProps) {
  const { brand, brandDark } = heroColor ? signInColors(heroColor) : MONEXA_COLORS;
  // Like the server: without a logo, only a colour brings the organization's name.
  const name = heroColor && orgName ? orgName : "Monexa";
  return (
    <div role="img" aria-label="Pratinjau halaman login">
      <div
        aria-hidden
        data-testid="login-preview"
        style={{ "--brand": brand, "--brand-dark": brandDark } as CSSProperties}
        className="flex min-h-52 overflow-hidden rounded-lg border bg-white text-slate-900"
      >
        <div className="flex w-1/3 shrink-0 flex-col justify-center gap-2 bg-linear-to-br from-(--brand-dark) to-(--brand) p-3">
          <span className="h-2 w-4/5 rounded-full bg-white/80" />
          <span className="h-2 w-3/5 rounded-full bg-white/50" />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center p-3">
          <div className="w-full max-w-52 space-y-3 rounded-xl border border-slate-200 p-4 shadow-sm">
            {logoUrl ? (
              // biome-ignore lint/performance/noImgElement: cross-origin portal URL, not optimizable by next/image
              <img src={logoUrl} alt="" className="mx-auto max-h-8 max-w-full object-contain" />
            ) : (
              <div className="flex min-w-0 items-center justify-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-(--brand) text-xs font-bold text-white">
                  {[...name][0]?.toUpperCase()}
                </span>
                <span className="truncate text-sm font-semibold">{name}</span>
              </div>
            )}
            <p className="text-center text-xs font-semibold">Masuk</p>
            <span className="block h-6 rounded-md border border-slate-200" />
            <span className="block h-6 rounded-md border border-slate-200" />
            <span className="flex h-7 items-center justify-center rounded-md bg-(--brand) text-xs font-semibold text-white">
              Masuk
            </span>
            <span className="block text-center text-[0.625rem] font-medium text-(--brand-dark)">
              Lupa password?
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

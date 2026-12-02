import type { CSSProperties } from "react";

/** The generic Monexa look the sign-in page falls back to without app branding. */
export const DEFAULT_SHOWCASE = {
  headline: "Satu akun untuk semua aplikasi Monexa",
  body: "Masuk sekali dan lanjutkan ke aplikasi yang Anda butuhkan.",
  colorFrom: "#0f766e",
  colorTo: "#134e4a",
} as const;

export type ShowcaseValues = {
  headline: string;
  body: string;
  colorFrom: string;
  colorTo: string;
  logoUrl: string | null;
  previewUrl: string | null;
};

/**
 * A scaled replica of the sign-in page's left showcase panel, so admins see the
 * result before saving. Blank fields show the generic default, like the real page.
 * Inline styles only: the real panel's stylesheet lives in monexa-auth.
 */
export function LoginShowcasePreview({ values }: { values: ShowcaseValues }) {
  const headline = values.headline.trim() || DEFAULT_SHOWCASE.headline;
  const body = values.body.trim() || DEFAULT_SHOWCASE.body;
  const from = values.colorFrom || DEFAULT_SHOWCASE.colorFrom;
  const to = values.colorTo || DEFAULT_SHOWCASE.colorTo;
  const panel: CSSProperties = {
    background: `linear-gradient(135deg, ${from}, ${to})`,
    color: "#ffffff",
  };
  return (
    <div
      data-testid="login-showcase-preview"
      role="img"
      aria-label="Pratinjau tampilan login"
      className="@container relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden rounded-xl p-5"
      style={panel}
    >
      <div className="flex h-8 items-center">
        {values.logoUrl ? (
          // biome-ignore lint/performance/noImgElement: blob: and cross-origin portal URLs can't go through next/image
          <img src={values.logoUrl} alt="" className="max-h-8 max-w-32 object-contain" />
        ) : (
          <span className="text-sm font-semibold tracking-wide">Monexa</span>
        )}
      </div>
      <div className="max-w-[60%] space-y-2">
        <p data-testid="showcase-headline" className="text-lg leading-tight font-bold">
          {headline}
        </p>
        <p data-testid="showcase-body" className="text-xs leading-snug opacity-90">
          {body}
        </p>
      </div>
      {values.previewUrl ? (
        <div
          className="absolute right-4 bottom-4 w-[38%] overflow-hidden rounded-lg border border-white/30 bg-white/15 p-1 shadow-lg backdrop-blur"
          data-testid="showcase-preview-frame"
        >
          {/* biome-ignore lint/performance/noImgElement: blob: and cross-origin portal URLs can't go through next/image */}
          <img src={values.previewUrl} alt="" className="w-full rounded-md object-cover" />
        </div>
      ) : null}
    </div>
  );
}

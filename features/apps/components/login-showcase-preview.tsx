import type { CSSProperties } from "react";

/** The generic Monexa look of the sign-in page; mirrors monexa-auth (messages.ts, monexa-theme.css). */
export const DEFAULT_SHOWCASE = {
  headline: "Satu akun untuk semua layanan Monexa.",
  body: "Masuk sekali, buka semua aplikasi yang Anda gunakan.",
  colorFrom: "#007a91",
  colorTo: "#009cdf",
} as const;

export const SHOWCASE_CHIPS = [
  "Satu akun, semua aplikasi",
  "Akses per organisasi",
  "Masuk aman (SSO)",
] as const;
const FOOTER = "Masuk aman dengan Monexa";

export type ShowcaseValues = {
  appName: string;
  headline: string;
  body: string;
  colorFrom: string;
  colorTo: string;
  logoUrl: string | null;
  previewUrl: string | null;
};

/** Design width of the real panel content; every size below is its px value scaled to the container. */
const DESIGN_WIDTH = 880;
const px = (n: number) => `${((n / DESIGN_WIDTH) * 100).toFixed(3)}cqw`;

const GLASS: CSSProperties = {
  background: "rgb(255 255 255 / 16%)",
  border: "1px solid rgb(255 255 255 / 30%)",
  backdropFilter: "blur(8px)",
};

/**
 * A scaled replica of the sign-in page's left showcase panel, so admins see the
 * result before saving. Blank fields show the generic default, like the real page.
 * Inline styles and container-relative units only: the real stylesheet lives in monexa-auth.
 * Decorative: the form beside it is the accessible source of every value.
 */
export function LoginShowcasePreview({ values }: { values: ShowcaseValues }) {
  const headline = values.headline.trim() || DEFAULT_SHOWCASE.headline;
  const body = values.body.trim() || DEFAULT_SHOWCASE.body;
  const from = values.colorFrom || DEFAULT_SHOWCASE.colorFrom;
  const to = values.colorTo || DEFAULT_SHOWCASE.colorTo;
  const appName = values.appName.trim() || "Monexa";
  return (
    <div
      data-testid="login-showcase-preview"
      aria-hidden="true"
      className="relative aspect-[16/10] w-full overflow-hidden rounded-xl text-white"
      style={{
        containerType: "inline-size",
        background: `linear-gradient(140deg, color-mix(in srgb, ${from} 70%, black), ${from} 40%, ${to})`,
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(90deg, color-mix(in srgb, ${from} 35%, black 65%) 0%, transparent 100%)`,
          opacity: 0.5,
        }}
      />
      <div
        className="relative flex h-full flex-col"
        style={{ gap: px(28), padding: `${px(32)} ${px(44)}` }}
      >
        <div
          className="flex items-center font-extrabold"
          style={{ gap: px(8), fontSize: px(20), letterSpacing: "-0.02em" }}
        >
          {values.logoUrl ? (
            // biome-ignore lint/performance/noImgElement: blob: and cross-origin portal URLs can't go through next/image
            <img
              src={values.logoUrl}
              alt=""
              data-testid="showcase-logo"
              className="object-contain"
              style={{
                width: px(38),
                height: px(38),
                borderRadius: px(11),
                padding: px(4),
                background: "rgb(255 255 255 / 92%)",
              }}
            />
          ) : (
            <span
              data-testid="showcase-mark"
              className="grid place-items-center"
              style={{ ...GLASS, width: px(38), height: px(38), borderRadius: px(11) }}
            >
              <svg
                width="58%"
                height="58%"
                viewBox="0 0 32 32"
                fill="none"
                role="presentation"
                aria-hidden="true"
              >
                <path
                  d="M6 24V9l10 9 10-9v15"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          )}
          <span data-testid="showcase-app-name">{appName}</span>
        </div>
        <div>
          <p
            data-testid="showcase-headline"
            className="font-extrabold"
            style={{
              margin: `0 0 ${px(10)}`,
              fontSize: px(44),
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            {headline}
          </p>
          <p
            data-testid="showcase-body"
            style={{
              margin: 0,
              maxWidth: px(440),
              fontSize: px(16),
              lineHeight: 1.6,
              color: "rgb(255 255 255 / 92%)",
            }}
          >
            {body}
          </p>
        </div>
        <div className="flex flex-1 items-center justify-center">
          {values.previewUrl ? (
            <figure
              data-testid="showcase-preview-frame"
              className="m-0"
              style={{
                ...GLASS,
                maxWidth: px(380),
                padding: px(6),
                borderRadius: px(20),
                transform: "rotate(-2deg)",
              }}
            >
              {/* biome-ignore lint/performance/noImgElement: blob: and cross-origin portal URLs can't go through next/image */}
              <img
                src={values.previewUrl}
                alt=""
                className="block w-full object-cover object-top"
                style={{ maxHeight: px(200), borderRadius: px(14) }}
              />
            </figure>
          ) : (
            <ul
              data-testid="showcase-chips"
              className="m-0 flex list-none flex-col p-0"
              style={{ gap: px(10) }}
            >
              {SHOWCASE_CHIPS.map((chip, i) => (
                <li
                  key={chip}
                  className="flex w-fit items-center font-bold"
                  style={{
                    ...GLASS,
                    gap: px(10),
                    padding: `${px(8)} ${px(14)}`,
                    borderRadius: px(14),
                    fontSize: px(15),
                    marginLeft: [0, px(48), px(16)][i],
                    transform: `rotate(${[-1.5, 1.5, -1][i]}deg)`,
                  }}
                >
                  <span
                    className="block"
                    style={{
                      width: px(26),
                      height: px(26),
                      borderRadius: px(8),
                      background: "rgb(255 255 255 / 18%)",
                    }}
                  />
                  {chip}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p
          data-testid="showcase-foot"
          className="m-0"
          style={{ fontSize: px(13), color: "rgb(255 255 255 / 85%)" }}
        >
          {FOOTER}
        </p>
      </div>
    </div>
  );
}

/** Minimum WCAG contrast of white text on a gradient colour; mirrors monexa-auth. */
export const MIN_CONTRAST = 4.5;

const channel = (value: number): number => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance of a `#rrggbb` colour. */
export function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** Contrast ratio of white text on `hex` (1 to 21). */
export function contrastOnWhite(hex: string): number {
  return 1.05 / (luminance(hex) + 0.05);
}

/** True when white text is readable on `hex` (>= 4.5:1). */
export function isReadableOnWhite(hex: string): boolean {
  return contrastOnWhite(hex) >= MIN_CONTRAST;
}

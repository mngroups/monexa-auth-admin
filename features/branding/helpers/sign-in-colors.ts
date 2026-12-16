import { isReadableOnWhite } from "@/features/apps/helpers/contrast";

export type SignInColors = { brand: string; brandDark: string };

const scale = (hex: string, factor: number): string =>
  `#${[1, 3, 5]
    .map((i) => Math.floor(Number.parseInt(hex.slice(i, i + 2), 16) * factor))
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;

/**
 * What the sign-in page makes of an organization's main colour (lower-case
 * `#rrggbb`): darkened until white text on it is readable. Mirrors
 * `src/branding/sign-in-colors.ts` in monexa-auth; change both together.
 */
export function signInColors(hero: string): SignInColors {
  let brand = hero;
  while (!isReadableOnWhite(brand)) brand = scale(brand, 0.95);
  return { brand, brandDark: scale(brand, 0.82) };
}

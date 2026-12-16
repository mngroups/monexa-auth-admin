import { describe, expect, it } from "vitest";

import { signInColors } from "../sign-in-colors";

describe("signInColors", () => {
  // Outputs of `signInColors` in monexa-auth: the preview must show what the sign-in page shows.
  it.each([
    ["#0f766e", "#0f766e", "#0c605a"],
    ["#000000", "#000000", "#000000"],
    ["#7c3aed", "#7c3aed", "#652fc2"],
    ["#ffffff", "#717171", "#5c5c5c"],
    ["#fde047", "#857422", "#6d5f1b"],
  ])("derives the same colour as the server for %s", (hero, brand, brandDark) => {
    expect(signInColors(hero)).toEqual({ brand, brandDark });
  });
});

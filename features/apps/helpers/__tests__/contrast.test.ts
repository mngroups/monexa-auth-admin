import { describe, expect, it } from "vitest";

import { HEX_COLOR } from "../../schema";
import { contrastOnWhite, isReadableOnWhite, luminance } from "../contrast";

describe("contrast", () => {
  it("computes the WCAG luminance of black and white", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#ffffff")).toBeCloseTo(1, 5);
  });

  it("gives 21:1 for black and 1:1 for white", () => {
    expect(contrastOnWhite("#000000")).toBeCloseTo(21, 5);
    expect(contrastOnWhite("#ffffff")).toBeCloseTo(1, 5);
  });

  it("uses the linear branch for very dark channels", () => {
    expect(luminance("#010101")).toBeCloseTo(0.0003, 4);
  });

  it("accepts dark colours and refuses light ones at the 4.5:1 line", () => {
    expect(isReadableOnWhite("#0f766e")).toBe(true);
    expect(isReadableOnWhite("#f5f5f5")).toBe(false);
    expect(isReadableOnWhite("#767676")).toBe(true); // 4.54:1
    expect(isReadableOnWhite("#777777")).toBe(false); // 4.48:1
  });

  it("matches only #rrggbb", () => {
    expect(HEX_COLOR.test("#0F766e")).toBe(true);
    expect(HEX_COLOR.test("#fff")).toBe(false);
    expect(HEX_COLOR.test("0f766e")).toBe(false);
  });
});

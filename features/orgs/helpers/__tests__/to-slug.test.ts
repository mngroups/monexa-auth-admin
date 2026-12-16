import { describe, expect, it } from "vitest";

import { SLUG_PATTERN } from "../../schema";
import { toSlug } from "../to-slug";

describe("toSlug", () => {
  it.each([
    ["Toko Maju", "toko-maju"],
    ["PT. Kopi & Senja", "pt-kopi-senja"],
    ["Café Élan", "cafe-elan"],
    ["日本", ""],
    ["  --  ", ""],
  ])("slug %s", (name, slug) => {
    expect(toSlug(name)).toBe(slug);
  });

  it("stays valid when a long name is cut at a separator", () => {
    const slug = toSlug(`${"a".repeat(62)} b`);
    expect(slug).toBe("a".repeat(62));
    expect(slug).toMatch(SLUG_PATTERN);
    expect(toSlug("x".repeat(80))).toHaveLength(63);
  });
});

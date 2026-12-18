import { describe, expect, it } from "vitest";
import { APP_IMAGE_LIMITS } from "@/features/apps/schema";
import nextConfig from "../next.config.mjs";

describe("next.config", () => {
  it("lets a Server Action carry the largest image upload (Next's default is 1 MB)", () => {
    const limit = nextConfig.experimental?.serverActions?.bodySizeLimit;
    const largest = Math.max(...Object.values(APP_IMAGE_LIMITS).map((l) => l.maxBytes));
    // The multipart envelope adds a little on top of the file itself.
    const mb = Number(/^(\d+(?:\.\d+)?)mb$/.exec(String(limit))?.[1] ?? 1);
    expect(mb * 1024 * 1024).toBeGreaterThan(largest + 64 * 1024);
  });
});

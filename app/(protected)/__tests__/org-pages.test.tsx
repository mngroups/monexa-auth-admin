import { render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isPlatformAdmin = vi.fn();
vi.mock("@/lib/permissions/server", () => ({ isPlatformAdmin }));
vi.mock("@/features/members/components/members-page", () => ({ MembersPage: () => <p>page</p> }));
vi.mock("@/features/branding/components/branding-page", () => ({
  BrandingPage: () => <p>page</p>,
}));

const pages = [
  ["/members", (await import("../members/page")).default],
  ["/branding", (await import("../branding/page")).default],
] as const;

describe("pages about the organization signed in to", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(pages)("redirects a platform admin from %s to /orgs", async (_path, Page) => {
    isPlatformAdmin.mockResolvedValue(true);
    await Page();
    expect(redirect).toHaveBeenCalledWith("/orgs");
  });

  it.each(pages)("shows %s to an org admin", async (_path, Page) => {
    isPlatformAdmin.mockResolvedValue(false);
    render(await Page());
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });
});

import { isRouteAllowed } from "@mono/auth";
import { describe, expect, it } from "vitest";

import { ORG_MENU, PLATFORM_MENU } from "@/features/app-shell/constants/menu-items";
import { ADMIN_PERMISSIONS } from "../admin";
import { ROUTE_PERMISSIONS } from "../routes";

const allowed = (path: string, granted: string[]) =>
  isRouteAllowed(ROUTE_PERMISSIONS, path, new Set(granted));

describe("ROUTE_PERMISSIONS", () => {
  it("maps every menu entry to its admin permissions", () => {
    expect(ROUTE_PERMISSIONS).toEqual({
      "/members": [ADMIN_PERMISSIONS.memberManage, ADMIN_PERMISSIONS.platformAll],
      "/branding": [ADMIN_PERMISSIONS.brandingManage, ADMIN_PERMISSIONS.platformAll],
      "/activity": [ADMIN_PERMISSIONS.activityView, ADMIN_PERMISSIONS.platformAll],
      "/orgs": [ADMIN_PERMISSIONS.platformAll],
      "/apps": [ADMIN_PERMISSIONS.platformAll],
      "/users": [ADMIN_PERMISSIONS.platformAll],
    });
    expect(PLATFORM_MENU.map((item) => item.href)).toEqual([
      "/orgs",
      "/users",
      "/apps",
      "/activity",
    ]);
    expect(ORG_MENU.map((item) => item.href)).toEqual(["/members", "/branding", "/activity"]);
  });

  it("lets an org admin reach members and activity but not platform pages", () => {
    const granted = ["org.member:manage", "org.activity:view"];
    expect(allowed("/members", granted)).toBe(true);
    expect(allowed("/activity", granted)).toBe(true);
    expect(allowed("/branding", granted)).toBe(false);
    expect(allowed("/orgs", granted)).toBe(false);
    expect(allowed("/apps", granted)).toBe(false);
    expect(allowed("/users", granted)).toBe(false);
  });

  it("lets a platform admin reach every platform page", () => {
    for (const path of ["/members", "/branding", "/activity", "/orgs", "/apps", "/users"]) {
      expect(allowed(path, ["platform:all"])).toBe(true);
    }
  });

  it("gates /apps/<id> with the /apps prefix: platform:all only", () => {
    expect(allowed("/apps/7f1c", ["platform:all"])).toBe(true);
    expect(allowed("/apps/7f1c", ["org.member:manage"])).toBe(false);
    expect(allowed("/apps/7f1c", [])).toBe(false);
  });

  it("gates every page of an organization and its setup with the /orgs prefix", () => {
    for (const path of ["/orgs/new", "/orgs/7f1c", "/orgs/7f1c/setup"]) {
      expect(allowed(path, ["platform:all"])).toBe(true);
      expect(allowed(path, ["org.member:manage", "org.branding:manage"])).toBe(false);
    }
  });
});

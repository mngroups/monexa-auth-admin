"use client";

import { usePermissions } from "@mono/auth/react";

import { ADMIN_PERMISSIONS } from "@/lib/permissions/admin";

/** The API answers 403 without org.role:assign; `isGranted` does not let platform:all cover org.*. */
export function useCanAssignAccess(): boolean {
  const { has } = usePermissions();
  return has(ADMIN_PERMISSIONS.roleAssign, ADMIN_PERMISSIONS.platformAll);
}

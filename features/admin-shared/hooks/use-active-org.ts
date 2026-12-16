"use client";

import { createContext, createElement, type ReactNode, useContext, useMemo } from "react";

export type ActiveOrg = { id: string; name: string };

const ActiveOrgContext = createContext<ActiveOrg | null>(null);

/** Fed by the protected layout: the id for org-scoped query keys, the name for page titles. */
export function ActiveOrgProvider({
  orgId,
  orgName = "",
  children,
}: {
  orgId: string | null;
  orgName?: string;
  children: ReactNode;
}) {
  const value = useMemo(() => (orgId ? { id: orgId, name: orgName } : null), [orgId, orgName]);
  return createElement(ActiveOrgContext.Provider, { value }, children);
}

export function useActiveOrg(): ActiveOrg | null {
  return useContext(ActiveOrgContext);
}

/** The active org id; part of every org-scoped React Query key. */
export function useActiveOrgId(): string | null {
  return useActiveOrg()?.id ?? null;
}

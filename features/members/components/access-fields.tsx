"use client";

import { Badge, Checkbox } from "@mono/ui";
import Link from "next/link";
import { useId } from "react";

import type { OrgApp } from "@/features/orgs/schema";

import { accessLabel, groupAccess } from "../helpers/group-access";
import type { OrgRole } from "../schema";

type AccessFieldsProps = {
  roles: OrgRole[];
  /** The organization's apps, where they are known. */
  apps?: OrgApp[];
  value: string[];
  onChange: (roleIds: string[]) => void;
  readOnly?: boolean;
  /** Where to switch apps on, for whoever may. */
  appsHref?: string;
};

/** One block per app with its roles as checkboxes: a person may hold several roles in one app. */
export function AccessFields({
  roles,
  apps,
  value,
  onChange,
  readOnly = false,
  appsHref,
}: AccessFieldsProps) {
  const baseId = useId();

  if (readOnly) {
    const held = groupAccess(roles.filter((role) => value.includes(role.id)));
    return (
      <ul className="space-y-1 text-sm">
        {held.map((group) => (
          <li key={group.appId}>{accessLabel(group)}</li>
        ))}
      </ul>
    );
  }

  const groups = groupAccess(roles, apps);
  if (groups.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {apps
          ? "Belum ada aplikasi yang dipakai organisasi ini."
          : "Belum ada akses yang bisa dipilih untuk organisasi ini."}{" "}
        {appsHref && (
          <Link href={appsHref} className="font-medium text-primary underline underline-offset-2">
            Pilih aplikasi
          </Link>
        )}
      </p>
    );
  }

  const toggle = (roleId: string, checked: boolean) =>
    onChange(checked ? [...value, roleId] : value.filter((id) => id !== roleId));

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <fieldset key={group.appId} className="rounded-lg border p-3">
          <legend className="flex items-center gap-2 px-1 text-sm font-medium">
            {group.appName}
            {group.appInactive && <Badge variant="secondary">Aplikasi nonaktif</Badge>}
          </legend>
          {group.roles.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aplikasi ini belum punya peran.</p>
          ) : (
            <div className="space-y-1">
              {group.roles.map((role) => {
                const id = `${baseId}-${role.id}`;
                return (
                  <div key={role.id} className="flex items-start gap-3 py-1.5">
                    <Checkbox
                      id={id}
                      className="mt-0.5"
                      checked={value.includes(role.id)}
                      onCheckedChange={(checked) => toggle(role.id, checked === true)}
                      aria-describedby={role.description ? `${id}-about` : undefined}
                    />
                    <div className="min-w-0 flex-1">
                      <label htmlFor={id} className="block cursor-pointer text-sm">
                        {role.name}
                      </label>
                      {role.description && (
                        <p id={`${id}-about`} className="text-xs text-muted-foreground">
                          {role.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </fieldset>
      ))}
    </div>
  );
}

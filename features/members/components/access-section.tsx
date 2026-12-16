"use client";

import { Skeleton } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";

import { useAccessOptions } from "../hooks/use-access-options";
import type { MemberScope } from "../scope";
import { AccessFields } from "./access-fields";

/** The editable access block with its loading and error states. */
export function AccessSection({
  scope,
  value,
  onChange,
  appsHref,
}: {
  scope: MemberScope;
  value: string[];
  onChange: (roleIds: string[]) => void;
  appsHref?: string;
}) {
  const options = useAccessOptions(scope, true);
  if (options.isLoading) return <Skeleton className="h-24 w-full" data-testid="access-skeleton" />;
  if (options.error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {getErrorMessage(options.error)}
      </p>
    );
  }
  return (
    <AccessFields
      roles={options.roles}
      apps={options.apps}
      value={value}
      onChange={onChange}
      appsHref={appsHref}
    />
  );
}

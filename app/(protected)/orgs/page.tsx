import { redirect } from "next/navigation";

import { OrgsPage } from "@/features/orgs/components/orgs-page";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  // Links to the detail modal that this page had before each organization got its own.
  const { modal, target } = await searchParams;
  if (modal === "detail" && typeof target === "string" && target) {
    return redirect(`/orgs/${encodeURIComponent(target)}`);
  }
  return <OrgsPage />;
}

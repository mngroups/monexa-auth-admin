import { redirect } from "next/navigation";

import { MembersPage } from "@/features/members/components/members-page";
import { isPlatformAdmin } from "@/lib/permissions/server";

export default async function Page() {
  // This page follows the organization signed in to, which is arbitrary for a platform admin.
  if (await isPlatformAdmin()) return redirect("/orgs");
  return <MembersPage />;
}

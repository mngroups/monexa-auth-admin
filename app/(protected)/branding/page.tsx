import { redirect } from "next/navigation";

import { BrandingPage } from "@/features/branding/components/branding-page";
import { isPlatformAdmin } from "@/lib/permissions/server";

export default async function Page() {
  // This page follows the organization signed in to, which is arbitrary for a platform admin.
  if (await isPlatformAdmin()) return redirect("/orgs");
  return <BrandingPage />;
}

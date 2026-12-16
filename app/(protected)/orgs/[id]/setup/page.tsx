import { OrgSetup } from "@/features/orgs/components/org-setup";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrgSetup id={id} />;
}

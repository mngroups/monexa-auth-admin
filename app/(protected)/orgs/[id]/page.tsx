import { OrgPage } from "@/features/orgs/components/org-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrgPage id={id} />;
}

import { notFound } from "next/navigation";
import { CommunityScreen } from "@/components/communities/community-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCommunityTitle, getCommunityPage } from "@/lib/communities/dal";
import { isCommunitySlug } from "@/lib/communities/limits";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const title = isCommunitySlug(slug) ? await getCommunityTitle(slug) : null;
  return {
    title: title ? `${title} · Sapimo` : "Comunidade · Sapimo",
  };
}

export default async function CommunityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isCommunitySlug(slug)) notFound();

  const viewer = await requireDashboardViewer();
  const page = await getCommunityPage(slug, viewer.userId);
  if (!page) notFound();

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="comunidades">
      <CommunityScreen
        community={page.community}
        topics={page.topics}
        hasMoreTopics={page.hasMoreTopics}
        members={page.members}
      />
    </DashboardShell>
  );
}

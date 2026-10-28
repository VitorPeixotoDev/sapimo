import { notFound } from "next/navigation";
import { CommunityBackLink } from "@/components/communities/back-link";
import { TopicDiscussion } from "@/components/communities/topic-discussion";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getTopicPage, getTopicTitle } from "@/lib/communities/dal";
import { isCommunityId, isCommunitySlug } from "@/lib/communities/limits";
import { communityHref } from "@/lib/communities/paths";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const title =
    isCommunitySlug(slug) && isCommunityId(id) ? await getTopicTitle(slug, id) : null;
  return { title: title ? `${title} · SAPIMO` : "Tópico · SAPIMO" };
}

export default async function TopicoPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  if (!isCommunitySlug(slug) || !isCommunityId(id)) notFound();

  const viewer = await requireDashboardViewer();
  const page = await getTopicPage(slug, id, viewer.userId);
  if (!page) notFound();

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="comunidades">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={communityHref(slug)} label={page.community.name} />
        <TopicDiscussion
          viewerId={viewer.userId}
          community={page.community}
          topic={page.topic}
          replies={page.replies}
        />
      </div>
    </DashboardShell>
  );
}

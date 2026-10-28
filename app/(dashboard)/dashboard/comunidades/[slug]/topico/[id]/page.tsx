import { notFound } from "next/navigation";
import { CommunityBackLink } from "@/components/communities/back-link";
import { BackToTop } from "@/components/communities/back-to-top";
import { TopicDiscussion } from "@/components/communities/topic-discussion";
import { TopicReadMarker } from "@/components/communities/topic-read-marker";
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
      <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-6 overflow-x-clip px-4 py-6 md:px-0 md:py-0">
        <div className="sticky top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-20 -mx-4 bg-paper/90 px-4 py-2 backdrop-blur-md md:static md:top-auto md:mx-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
          <CommunityBackLink href={communityHref(slug)} label={page.community.name} />
        </div>
        <TopicReadMarker topicId={page.topic.id} />
        <TopicDiscussion
          viewerId={viewer.userId}
          community={page.community}
          topic={page.topic}
          replies={page.replies}
        />
      </div>
      <BackToTop />
    </DashboardShell>
  );
}

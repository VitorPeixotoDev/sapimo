import { notFound } from "next/navigation";
import { CommunityBackLink } from "@/components/communities/back-link";
import { BackToTop } from "@/components/communities/back-to-top";
import { ReviewDiscussion } from "@/components/review-clubs/review-discussion";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getReviewPage, getReviewTitle } from "@/lib/review-clubs/dal";
import { isReviewClubId, isReviewClubSlug } from "@/lib/review-clubs/limits";
import { reviewClubHref } from "@/lib/review-clubs/paths";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const title =
    isReviewClubSlug(slug) && isReviewClubId(id) ? await getReviewTitle(slug, id) : null;
  return { title: title ? `${title} · Sapimo` : "Resenha · Sapimo" };
}

export default async function ResenhaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ comentarios?: string | string[] }>;
}) {
  const { slug, id } = await params;
  if (!isReviewClubSlug(slug) || !isReviewClubId(id)) notFound();
  const query = await searchParams;
  const rawPage = Array.isArray(query.comentarios) ? query.comentarios[0] : query.comentarios;
  const commentPage = Math.max(0, Number.parseInt(rawPage ?? "1", 10) || 1) - 1;

  const viewer = await requireDashboardViewer();
  const page = await getReviewPage(slug, id, viewer.userId, commentPage);
  if (!page) notFound();

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="resenhas">
      <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-6 overflow-x-clip px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={reviewClubHref(slug)} label={page.club.name} />
        <ReviewDiscussion
          viewerId={viewer.userId}
          club={page.club}
          review={page.review}
          comments={page.comments}
          commentPage={page.commentPage}
          hasMoreComments={page.hasMoreComments}
        />
      </div>
      <BackToTop />
    </DashboardShell>
  );
}

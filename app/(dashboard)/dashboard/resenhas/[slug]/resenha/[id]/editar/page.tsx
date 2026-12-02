import { notFound, redirect } from "next/navigation";
import { CommunityBackLink } from "@/components/communities/back-link";
import { ReviewForm } from "@/components/review-clubs/review-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getReviewPage } from "@/lib/review-clubs/dal";
import { isReviewClubId, isReviewClubSlug } from "@/lib/review-clubs/limits";
import { reviewHref } from "@/lib/review-clubs/paths";

export const metadata = {
  title: "Editar resenha · Sapimo",
};

export default async function EditarResenhaPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  if (!isReviewClubSlug(slug) || !isReviewClubId(id)) notFound();

  const viewer = await requireDashboardViewer();
  const page = await getReviewPage(slug, id, viewer.userId);
  if (!page) notFound();
  if (page.review.author.id !== viewer.userId) redirect(reviewHref(slug, id));

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="resenhas">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={reviewHref(slug, id)} label={page.review.title} />
        <ReviewForm
          mode="edit"
          slug={slug}
          reviewId={id}
          initial={{
            title: page.review.title,
            content: page.review.content,
            coverImage: page.review.coverImage,
          }}
        />
      </div>
    </DashboardShell>
  );
}

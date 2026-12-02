import { notFound, redirect } from "next/navigation";
import { CommunityBackLink } from "@/components/communities/back-link";
import { ReviewForm } from "@/components/review-clubs/review-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getReviewClub } from "@/lib/review-clubs/dal";
import { isReviewClubSlug } from "@/lib/review-clubs/limits";
import { reviewClubHref } from "@/lib/review-clubs/paths";

export const metadata = {
  title: "Nova resenha · Sapimo",
};

export default async function NovaResenhaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isReviewClubSlug(slug)) notFound();

  const viewer = await requireDashboardViewer();
  const club = await getReviewClub(slug, viewer.userId);
  if (!club) notFound();
  if (club.viewerRole !== "owner") redirect(reviewClubHref(slug));

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="resenhas">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={reviewClubHref(slug)} label={club.name} />
        <ReviewForm mode="create" slug={slug} />
      </div>
    </DashboardShell>
  );
}

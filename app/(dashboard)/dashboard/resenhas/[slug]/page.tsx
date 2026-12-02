import { notFound } from "next/navigation";
import { ReviewClubScreen } from "@/components/review-clubs/club-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getReviewClubPage, getReviewClubTitle } from "@/lib/review-clubs/dal";
import { isReviewClubSlug } from "@/lib/review-clubs/limits";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const title = isReviewClubSlug(slug) ? await getReviewClubTitle(slug) : null;
  return {
    title: title ? `${title} · Sapimo` : "Clube de resenhas · Sapimo",
  };
}

export default async function ClubeDeResenhasPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  const { slug } = await params;
  if (!isReviewClubSlug(slug)) notFound();
  const query = await searchParams;
  const rawPage = Array.isArray(query.pagina) ? query.pagina[0] : query.pagina;
  const pageNumber = Math.max(0, Number.parseInt(rawPage ?? "1", 10) || 1) - 1;

  const viewer = await requireDashboardViewer();
  const page = await getReviewClubPage(slug, viewer.userId, pageNumber);
  if (!page) notFound();

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="resenhas">
      <ReviewClubScreen
        club={page.club}
        reviews={page.reviews}
        page={page.page}
        hasMoreReviews={page.hasMoreReviews}
      />
    </DashboardShell>
  );
}

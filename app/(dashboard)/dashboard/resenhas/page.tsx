import { ReviewClubFeedScreen } from "@/components/review-clubs/feed-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { listOwnedReviewClubs } from "@/lib/review-clubs/dal";
import { listDiscoveryReviews, listFollowedReviews } from "@/lib/review-clubs/feed";
import { REVIEW_CLUB_CREATE_LIMIT } from "@/lib/review-clubs/limits";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Clube de Resenhas · Sapimo",
};

export default async function ResenhasPage() {
  const viewer = await requireDashboardViewer();
  const [following, discoveries, ownedClubs] = await Promise.all([
    listFollowedReviews(viewer.userId, null),
    listDiscoveryReviews(viewer.userId, null),
    listOwnedReviewClubs(viewer.userId),
  ]);

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="resenhas">
      <ReviewClubFeedScreen
        following={following.reviews}
        hasMoreFollowing={following.hasMore}
        discoveries={discoveries.reviews}
        hasMoreDiscoveries={discoveries.hasMore}
        ownedClubs={ownedClubs}
        canCreate={ownedClubs.length < REVIEW_CLUB_CREATE_LIMIT}
      />
    </DashboardShell>
  );
}

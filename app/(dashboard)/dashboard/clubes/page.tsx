import { ClubesScreen } from "@/components/club/clubes-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { listDiscoveryClubPosts, listFollowedClubPosts } from "@/lib/club/dal";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Clubes de autores · Sapimo",
};

export default async function ClubesPage() {
  const viewer = await requireDashboardViewer();
  const [following, discoveries] = await Promise.all([
    listFollowedClubPosts(viewer.userId, null),
    listDiscoveryClubPosts(viewer.userId, null),
  ]);

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="clubes">
      <ClubesScreen
        viewerId={viewer.userId}
        following={following.posts}
        hasMoreFollowing={following.hasMore}
        discoveries={discoveries.posts}
        hasMoreDiscoveries={discoveries.hasMore}
      />
    </DashboardShell>
  );
}

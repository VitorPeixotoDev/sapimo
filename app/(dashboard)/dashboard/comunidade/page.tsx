import { ManageScreen } from "@/components/communities/manage-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { listOwnedCommunities } from "@/lib/communities/dal";
import { COMMUNITY_CREATE_LIMIT } from "@/lib/communities/limits";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Suas comunidades · Sapimo",
};

export default async function ComunidadePage() {
  const viewer = await requireAuthorWorkspace();
  const communities = await listOwnedCommunities(viewer.userId);

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="comunidade">
      <ManageScreen
        communities={communities}
        canCreate={communities.length < COMMUNITY_CREATE_LIMIT}
      />
    </DashboardShell>
  );
}

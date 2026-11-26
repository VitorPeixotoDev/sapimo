import { ExploreScreen } from "@/components/communities/explore-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { countCreatedCommunities, listCommunities } from "@/lib/communities/dal";
import { COMMUNITY_CREATE_LIMIT } from "@/lib/communities/limits";
import type { CommunityExploreFilter } from "@/lib/communities/types";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Comunidades · Sapimo",
};

export default async function ComunidadesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; filtro?: string | string[] }>;
}) {
  const viewer = await requireDashboardViewer();
  const params = await searchParams;
  const query = firstParam(params.q).slice(0, 80);
  const filter: CommunityExploreFilter = firstParam(params.filtro) === "minhas" ? "minhas" : "todas";
  const [communities, createdCount] = await Promise.all([
    listCommunities(viewer.userId, query, filter),
    countCreatedCommunities(viewer.userId),
  ]);

  return (
    <DashboardShell
      user={viewer.user}
      preferences={viewer.preferences}
      section="comunidades"
    >
      <ExploreScreen
        query={query}
        filter={filter}
        communities={communities}
        canCreate={createdCount < COMMUNITY_CREATE_LIMIT}
      />
    </DashboardShell>
  );
}

function firstParam(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

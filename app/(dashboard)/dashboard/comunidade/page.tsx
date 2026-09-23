import { CommunityCreate } from "@/components/community/community-create";
import { CommunityView } from "@/components/community/community-view";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getAuthorCommunity } from "@/lib/community/dal";
import { defaultCommunityName } from "@/lib/community/text";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Comunidade · SAPIMO",
};

export default async function ComunidadePage() {
  const viewer = await requireAuthorWorkspace();
  const community = await getAuthorCommunity(viewer.userId);

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="comunidade">
      <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-0 md:py-0">
        {community ? (
          <CommunityView
            name={community.name}
            authorName={viewer.user.name?.trim() || "Autor"}
          />
        ) : (
          <CommunityCreate defaultName={defaultCommunityName(viewer.user.name)} />
        )}
      </div>
    </DashboardShell>
  );
}

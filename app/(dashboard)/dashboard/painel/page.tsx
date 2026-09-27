import { AuthorPanel } from "@/components/dashboard/author-panel";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getAuthorPanel, markAuthorPanelSeen } from "@/lib/dashboard/author-panel";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Painel do Autor · SAPIMO",
};

export default async function AuthorPanelPage() {
  const viewer = await requireAuthorWorkspace();
  await markAuthorPanelSeen(viewer.userId);
  const authorName = viewer.user.name?.trim() || "Autor";
  const panel = await getAuthorPanel(viewer.userId);

  return (
    <DashboardShell
      user={viewer.user}
      preferences={viewer.preferences}
      section="painel"
      panelNotices={0}
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-0 md:py-0">
        <AuthorPanel authorName={authorName} activity={panel.activity} comments={panel.comments} />
      </div>
    </DashboardShell>
  );
}

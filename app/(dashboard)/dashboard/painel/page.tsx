import { AuthorPanel } from "@/components/dashboard/author-panel";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getAuthorBetaDesk } from "@/lib/beta-reader/dal";
import { getAuthorPanel, markAuthorPanelSeen } from "@/lib/dashboard/author-panel";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import { redirectUnlessSubscriberAuthor } from "@/lib/subscription/author-access";

export const metadata = {
  title: "Painel do Autor · Sapimo",
};

export default async function AuthorPanelPage() {
  const viewer = await requireAuthorWorkspace();
  await redirectUnlessSubscriberAuthor(viewer.userId);
  await markAuthorPanelSeen(viewer.userId);
  const authorName = viewer.user.name?.trim() || "Autor";
  const [panel, betaDesk] = await Promise.all([
    getAuthorPanel(viewer.userId),
    getAuthorBetaDesk(viewer.userId),
  ]);

  return (
    <DashboardShell
      user={viewer.user}
      preferences={viewer.preferences}
      section="painel"
      panelNotices={0}
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-0 md:py-0">
        <AuthorPanel
          authorName={authorName}
          activity={panel.activity}
          texts={panel.texts}
          comments={panel.comments}
          betaDesk={betaDesk}
          sections={panel.sections}
        />
      </div>
    </DashboardShell>
  );
}

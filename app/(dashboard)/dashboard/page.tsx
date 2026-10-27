import { redirect } from "next/navigation";
import { DashboardHome } from "@/components/dashboard/dashboard-home";
import {
  ORIGINAIS_HREF,
  parseDashboardSection,
  prefersAuthorLayout,
} from "@/lib/dashboard/section";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getOwnedEditorPreferences } from "@/lib/documents/dal";
import {
  listBetaTastingChapters,
  listPublicTastingChapters,
  listSavedTastingChapters,
} from "@/lib/tasting/dal";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";

export const metadata = {
  title: "Painel · SAPIMO",
};

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const { user, preferences } = await requireDashboardViewer();
  const params = await searchParams;
  const section = parseDashboardSection(
    "secao" in params ? params.secao : undefined,
  );

  if (section === "originais" && prefersAuthorLayout(preferences.primaryRole)) {
    redirect(ORIGINAIS_HREF);
  }

  const [editorPreferences, tastings, betaTastings, savedTastings] = await Promise.all([
    getOwnedEditorPreferences(),
    listPublicTastingChapters(),
    listBetaTastingChapters(),
    listSavedTastingChapters(),
  ]);

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <DashboardHome
        user={user}
        documents={[]}
        dailyWords={[]}
        preferences={preferences}
        section="biblioteca"
        tastings={tastings}
        betaTastings={betaTastings}
        savedTastings={savedTastings}
      />
    </>
  );
}

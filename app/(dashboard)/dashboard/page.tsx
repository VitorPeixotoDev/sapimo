import { DashboardHome } from "@/components/dashboard/dashboard-home";
import { parseDashboardSection } from "@/lib/dashboard/section";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { listOwnedDocuments, getOwnedEditorPreferences } from "@/lib/documents/dal";
import { listPublicTastingChapters, listSavedTastingChapters } from "@/lib/tasting/dal";
import { listOwnedDailyWords } from "@/lib/writing/dal";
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
    preferences.primaryRole,
  );
  const documents = await listOwnedDocuments();
  const [editorPreferences, dailyWords, tastings, savedTastings] =
    await Promise.all([
      getOwnedEditorPreferences(),
      section === "originais" ? listOwnedDailyWords() : Promise.resolve([]),
      section === "originais" ? Promise.resolve([]) : listPublicTastingChapters(),
      section === "originais" ? Promise.resolve([]) : listSavedTastingChapters(),
    ]);

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <DashboardHome
        user={user}
        documents={documents}
        dailyWords={dailyWords}
        preferences={preferences}
        section={section}
        tastings={tastings}
        savedTastings={savedTastings}
      />
    </>
  );
}

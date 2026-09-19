import { DashboardHome } from "@/components/dashboard/dashboard-home";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import {
  getOwnedEditorPreferences,
  listOwnedDocuments,
} from "@/lib/documents/dal";
import { listOwnedDailyWords } from "@/lib/writing/dal";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";

export const metadata = {
  title: "Originais · SAPIMO",
};

export default async function OriginaisPage() {
  const { user, preferences } = await requireAuthorWorkspace();
  const [documents, editorPreferences, dailyWords] = await Promise.all([
    listOwnedDocuments(),
    getOwnedEditorPreferences(),
    listOwnedDailyWords(),
  ]);

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <DashboardHome
        user={user}
        documents={documents}
        dailyWords={dailyWords}
        preferences={preferences}
        section="originais"
        tastings={[]}
        savedTastings={[]}
      />
    </>
  );
}

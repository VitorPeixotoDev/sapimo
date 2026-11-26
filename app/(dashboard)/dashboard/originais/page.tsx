import { DashboardHome } from "@/components/dashboard/dashboard-home";
import { listBetaCommentCountsByManuscript } from "@/lib/beta-reader/dal";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import {
  getOwnedEditorPreferences,
  listOwnedDocuments,
} from "@/lib/documents/dal";
import { NOTES_DRAWER_ID } from "@/lib/notes/types";
import { listOwnedNotes } from "@/lib/notes/dal";
import { listOwnedDailyWords } from "@/lib/writing/dal";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";

export const metadata = {
  title: "Originais · Sapimo",
};

export default async function OriginaisPage({
  searchParams,
}: {
  searchParams: Promise<{ gaveta?: string | string[]; assinatura?: string | string[] }>;
}) {
  const { user, userId, preferences } = await requireAuthorWorkspace();
  const params = await searchParams;
  const gaveta = Array.isArray(params.gaveta) ? params.gaveta[0] : params.gaveta;
  const assinatura = Array.isArray(params.assinatura)
    ? params.assinatura[0]
    : params.assinatura;
  const [documents, notes, editorPreferences, dailyWords, betaCommentCounts] =
    await Promise.all([
      listOwnedDocuments(),
      listOwnedNotes(),
      getOwnedEditorPreferences(),
      listOwnedDailyWords(),
      listBetaCommentCountsByManuscript(userId),
    ]);

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <DashboardHome
        user={user}
        documents={documents}
        notes={notes}
        dailyWords={dailyWords}
        initialDrawer={gaveta === NOTES_DRAWER_ID ? NOTES_DRAWER_ID : undefined}
        preferences={preferences}
        section="originais"
        betaCommentCounts={betaCommentCounts}
        paywallOpen={assinatura === "1"}
        tastings={[]}
        savedTastings={[]}
      />
    </>
  );
}

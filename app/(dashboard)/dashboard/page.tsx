import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardHome } from "@/components/dashboard/dashboard-home";
import { resolveUserImage } from "@/lib/avatar/dal";
import { parseDashboardSection } from "@/lib/dashboard/section";
import { listOwnedDocuments, getOwnedEditorPreferences } from "@/lib/documents/dal";
import { getLiteraryPreferences } from "@/lib/onboarding";
import { listPublicTastingChapters } from "@/lib/tasting/dal";
import { listOwnedDailyWords } from "@/lib/writing/dal";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";

export const metadata = {
  title: "Painel · SAPIMO",
};

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const preferences = await getLiteraryPreferences(session.user.id);

  if (!preferences) {
    redirect("/onboarding");
  }

  const params = await searchParams;
  const section = parseDashboardSection(
    "secao" in params ? params.secao : undefined,
  );
  const documents = await listOwnedDocuments();
  const [image, editorPreferences, dailyWords, tastings] = await Promise.all([
    resolveUserImage(session.user.id, session.user.image),
    getOwnedEditorPreferences(),
    section === "originais" ? listOwnedDailyWords() : Promise.resolve([]),
    section === "originais" ? Promise.resolve([]) : listPublicTastingChapters(),
  ]);

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <DashboardHome
        user={{ ...session.user, image }}
        documents={documents}
        dailyWords={dailyWords}
        preferences={preferences}
        section={section}
        tastings={tastings}
      />
    </>
  );
}

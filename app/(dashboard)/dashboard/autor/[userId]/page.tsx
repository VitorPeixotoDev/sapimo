import { notFound } from "next/navigation";
import { AuthorProfilePanel } from "@/components/dashboard/author-profile-panel";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getPublicAuthor } from "@/lib/authors/dal";
import { getAuthorReaderPresence } from "@/lib/authors/presence";
import { getBetaReaderCard } from "@/lib/beta-reader/dal";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getOwnedEditorPreferences } from "@/lib/documents/dal";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/autor/[userId]">) {
  const { userId } = await params;
  const author = await getPublicAuthor(userId);
  return {
    title: author ? `${author.name} · Sapimo` : "Perfil · Sapimo",
  };
}

export default async function AuthorProfilePage({
  params,
}: PageProps<"/dashboard/autor/[userId]">) {
  const { userId } = await params;
  const [{ user, userId: viewerId, preferences }, author, editorPreferences, presence] =
    await Promise.all([
      requireDashboardViewer(),
      getPublicAuthor(userId),
      getOwnedEditorPreferences(),
      getAuthorReaderPresence(userId),
    ]);

  if (!author) {
    notFound();
  }

  const betaReader = await getBetaReaderCard({
    viewerId,
    profileId: author.id,
    viewerIsAuthor: preferences.primaryRole === "author",
  });

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <DashboardShell user={user} preferences={preferences} section="biblioteca">
        <AuthorProfilePanel author={author} presence={presence} betaReader={betaReader} />
      </DashboardShell>
    </>
  );
}

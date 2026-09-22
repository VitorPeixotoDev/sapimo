import { notFound } from "next/navigation";
import { AuthorProfilePanel } from "@/components/dashboard/author-profile-panel";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getPublicAuthor } from "@/lib/authors/dal";
import { prefersAuthorLayout } from "@/lib/dashboard/section";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getOwnedEditorPreferences } from "@/lib/documents/dal";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/autor/[userId]">) {
  const { userId } = await params;
  const author = await getPublicAuthor(userId);
  return {
    title: author ? `${author.name} · SAPIMO` : "Perfil · SAPIMO",
  };
}

export default async function AuthorProfilePage({
  params,
}: PageProps<"/dashboard/autor/[userId]">) {
  const { userId } = await params;
  const [{ user, preferences }, author, editorPreferences] = await Promise.all([
    requireDashboardViewer(),
    getPublicAuthor(userId),
    getOwnedEditorPreferences(),
  ]);

  if (!author) {
    notFound();
  }

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <DashboardShell user={user} preferences={preferences} section="biblioteca">
        <AuthorProfilePanel
          author={author}
          showAreaMenu={prefersAuthorLayout(preferences.primaryRole)}
        />
      </DashboardShell>
    </>
  );
}

import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { UserMenu } from "@/components/auth/user-menu";
import { EditorShell } from "@/components/editor/editor-shell";
import { ManuscriptProvider } from "@/components/editor/manuscript-provider";
import { WorkspaceProvider } from "@/components/editor/workspace-provider";
import { WritingWorkspace } from "@/components/editor/writing-workspace";
import { resolveUserImage } from "@/lib/avatar/dal";
import { getOwnedDocument, getOwnedEditorPreferences } from "@/lib/documents/dal";
import { fromStoredManuscript } from "@/lib/manuscript";
import { hasCompletedOnboarding } from "@/lib/onboarding";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";

export default async function EditorPage({
  params,
}: PageProps<"/editor/[docId]">) {
  const { docId } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (!(await hasCompletedOnboarding(session.user.id))) {
    redirect("/onboarding");
  }

  const document = await getOwnedDocument(docId);
  if (!document) {
    notFound();
  }

  const [image, editorPreferences] = await Promise.all([
    resolveUserImage(session.user.id, session.user.image),
    getOwnedEditorPreferences(),
  ]);

  return (
    <WorkspaceProvider>
      <ManuscriptProvider key={document.id} document={document}>
        <EditorPreferencesSync value={editorPreferences} />
        <EditorShell
          docId={document.id}
          initialTitle={document.title}
          initialContent={fromStoredManuscript(document.structure, document.chapters)}
          initialWorkspace={document.workspace}
          userMenu={<UserMenu user={{ ...session.user, image }} />}
        >
          <WritingWorkspace document={document} />
        </EditorShell>
      </ManuscriptProvider>
    </WorkspaceProvider>
  );
}

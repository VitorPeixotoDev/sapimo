import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { UserMenu } from "@/components/auth/user-menu";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";
import { PlotBoard } from "@/components/plot/plot-board";
import { resolveUserImage } from "@/lib/avatar/dal";
import {
  getOwnedDocument,
  getOwnedEditorPreferences,
} from "@/lib/documents/dal";
import { hasCompletedOnboarding } from "@/lib/onboarding";

export const metadata = {
  title: "Trama · SAPIMO",
};

export default async function TramaPage({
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
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <PlotBoard
        documentId={document.id}
        templateId={document.structure.templateId}
        structure={document.structure}
        plot={document.plot}
        workspace={document.workspace}
        hideSapienteIntro={editorPreferences.hideSapienteIntro}
        title={document.title}
        userMenu={<UserMenu user={{ ...session.user, image }} />}
      />
    </>
  );
}

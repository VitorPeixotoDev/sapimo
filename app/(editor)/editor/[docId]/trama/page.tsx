import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { UserMenu } from "@/components/auth/user-menu";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";
import { HandheldSurface } from "@/components/editor/editor-surface";
import { PlotBoard } from "@/components/plot/plot-board";
import { MobileTramaUnavailable } from "@/components/plot/mobile-trama-unavailable";
import { resolveUserImage } from "@/lib/avatar/dal";
import { isHandheldUserAgent } from "@/lib/device/handheld-ua";
import {
  getOwnedDocument,
  getOwnedEditorPreferences,
} from "@/lib/documents/dal";
import {
  getLiteraryPreferences,
  hasCompletedOnboarding,
} from "@/lib/onboarding";
import { getSubscriberAuthors } from "@/lib/subscription/author-access";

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

  if (!(await getSubscriberAuthors(session.user.id))) {
    redirect(`/editor/${docId}?assinatura=1`);
  }

  const userAgent = (await headers()).get("user-agent") ?? "";
  const [image, editorPreferences, literaryPreferences] = await Promise.all([
    resolveUserImage(session.user.id, session.user.image),
    getOwnedEditorPreferences(),
    getLiteraryPreferences(session.user.id),
  ]);

  return (
    <>
      <EditorPreferencesSync value={editorPreferences} />
      <HandheldSurface
        handheld={isHandheldUserAgent(userAgent)}
        mobile={<MobileTramaUnavailable documentId={document.id} />}
      >
        <PlotBoard
          documentId={document.id}
          templateId={document.structure.templateId}
          structure={document.structure}
          plot={document.plot}
          workspace={document.workspace}
          favoriteAuthors={literaryPreferences?.favoriteAuthors ?? []}
          title={document.title}
          userMenu={<UserMenu user={{ ...session.user, image }} />}
        />
      </HandheldSurface>
    </>
  );
}

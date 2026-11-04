import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { UserMenu } from "@/components/auth/user-menu";
import { EditorSurface } from "@/components/editor/editor-surface";
import { ManuscriptProvider } from "@/components/editor/manuscript-provider";
import { WorkspaceProvider } from "@/components/editor/workspace-provider";
import { resolveUserImage } from "@/lib/avatar/dal";
import { isHandheldUserAgent } from "@/lib/device/handheld-ua";
import { getOwnedDocument, getOwnedEditorPreferences } from "@/lib/documents/dal";
import { hasCompletedOnboarding } from "@/lib/onboarding";
import { listOwnedDailyWords } from "@/lib/writing/dal";
import { EditorPreferencesSync } from "@/components/editor/editor-preferences-sync";
import { OpenSubscriberPaywall } from "@/components/subscription/subscriber-access";
import { getSubscriberAuthors } from "@/lib/subscription/author-access";

export default async function EditorPage({
  params,
  searchParams,
}: PageProps<"/editor/[docId]">) {
  const { docId } = await params;
  const query = await searchParams;
  const openBriefing = query.briefing === "1";
  const openPaywall = query.assinatura === "1";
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

  const userAgent = (await headers()).get("user-agent") ?? "";
  const subscriberAuthors = await getSubscriberAuthors(session.user.id);
  const [image, editorPreferences, dailyWords] = await Promise.all([
    resolveUserImage(session.user.id, session.user.image),
    getOwnedEditorPreferences(),
    listOwnedDailyWords(),
  ]);

  return (
    <WorkspaceProvider>
      <ManuscriptProvider key={document.id} document={document}>
        <EditorPreferencesSync value={editorPreferences} />
        <EditorSurface
          document={document}
          dailyWords={dailyWords}
          handheld={isHandheldUserAgent(userAgent)}
          openBriefing={openBriefing && subscriberAuthors}
          userMenu={<UserMenu user={{ ...session.user, image }} />}
        />
        {openPaywall ? <OpenSubscriberPaywall /> : null}
      </ManuscriptProvider>
    </WorkspaceProvider>
  );
}

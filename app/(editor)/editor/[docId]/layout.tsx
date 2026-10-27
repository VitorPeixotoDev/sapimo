import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { MouseCursorLog } from "@/components/editor/mouse-cursor-log";
import { getOwnedDocument } from "@/lib/documents/dal";
import { hasCompletedOnboarding } from "@/lib/onboarding";

export default async function EditorLayout({
  children,
  params,
}: LayoutProps<"/editor/[docId]">) {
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

  return (
    <>
      <MouseCursorLog />
      {children}
    </>
  );
}

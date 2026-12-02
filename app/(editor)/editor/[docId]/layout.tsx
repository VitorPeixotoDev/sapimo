import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { RememberDashboardSide } from "@/components/dashboard/remember-dashboard-side";
import { MouseCursorLog } from "@/components/editor/mouse-cursor-log";
import { SubscriberAccessProvider } from "@/components/subscription/subscriber-access";
import { getOwnedDocument } from "@/lib/documents/dal";
import { hasCompletedOnboarding } from "@/lib/onboarding";
import { getSubscriberAuthors } from "@/lib/subscription/author-access";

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

  const subscriberAuthors = await getSubscriberAuthors(session.user.id);

  return (
    <SubscriberAccessProvider subscriberAuthors={subscriberAuthors}>
      <RememberDashboardSide />
      <MouseCursorLog />
      {children}
    </SubscriberAccessProvider>
  );
}

import { notFound, redirect } from "next/navigation";
import { ClubScreen } from "@/components/club/club-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getClubPage, getClubTitle } from "@/lib/club/dal";
import { isUserId } from "@/lib/club/limits";
import { defaultClubName } from "@/lib/club/text";
import { CLUBE_HREF, prefersAuthorLayout } from "@/lib/dashboard/section";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getSubscriberAuthors } from "@/lib/subscription/author-access";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/clube/[authorId]">) {
  const { authorId } = await params;
  const title = isUserId(authorId) ? await getClubTitle(authorId) : null;
  return { title: title ? `${title} · SAPIMO` : "Clube do Autor · SAPIMO" };
}

export default async function AuthorClubPage({
  params,
}: PageProps<"/dashboard/clube/[authorId]">) {
  const { authorId } = await params;
  if (!isUserId(authorId)) notFound();

  const viewer = await requireDashboardViewer();
  const subscriberAuthors = await getSubscriberAuthors(viewer.userId);
  const data = await getClubPage(
    viewer.userId,
    authorId,
    viewer.userId === authorId &&
      prefersAuthorLayout(viewer.preferences.primaryRole) &&
      subscriberAuthors,
  );

  if (!data || (!data.club && !data.canPublish)) notFound();
  if (!data.club && data.canPublish) redirect(CLUBE_HREF);

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="clube">
      <ClubScreen
        viewerId={viewer.userId}
        defaultName={defaultClubName(data.authorName)}
        data={data}
      />
    </DashboardShell>
  );
}

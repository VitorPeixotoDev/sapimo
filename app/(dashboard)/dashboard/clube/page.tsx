import { notFound } from "next/navigation";
import { ClubScreen } from "@/components/club/club-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getClubPage } from "@/lib/club/dal";
import { defaultClubName } from "@/lib/club/text";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import { redirectUnlessSubscriberAuthor } from "@/lib/subscription/author-access";

export const metadata = {
  title: "Clube do Autor · Sapimo",
};

export default async function ClubeDoAutorPage() {
  const viewer = await requireAuthorWorkspace();
  await redirectUnlessSubscriberAuthor(viewer.userId);
  const data = await getClubPage(viewer.userId, viewer.userId, true);

  if (!data) notFound();

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="clube">
      <ClubScreen
        viewerId={viewer.userId}
        defaultName={defaultClubName(viewer.user.name)}
        data={data}
      />
    </DashboardShell>
  );
}

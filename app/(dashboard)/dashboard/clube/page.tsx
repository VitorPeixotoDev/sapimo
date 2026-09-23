import { notFound } from "next/navigation";
import { ClubScreen } from "@/components/club/club-screen";
import { getClubPage } from "@/lib/club/dal";
import { defaultClubName } from "@/lib/club/text";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Clube do Autor · SAPIMO",
};

export default async function ClubeDoAutorPage() {
  const viewer = await requireAuthorWorkspace();
  const data = await getClubPage(viewer.userId, viewer.userId, true);

  if (!data) notFound();

  return (
    <ClubScreen
      user={viewer.user}
      preferences={viewer.preferences}
      viewerId={viewer.userId}
      defaultName={defaultClubName(viewer.user.name)}
      data={data}
    />
  );
}

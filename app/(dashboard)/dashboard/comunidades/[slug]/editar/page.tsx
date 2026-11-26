import { notFound, redirect } from "next/navigation";
import { CommunityBackLink } from "@/components/communities/back-link";
import { CommunityForm } from "@/components/communities/community-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCommunity } from "@/lib/communities/dal";
import { isCommunitySlug } from "@/lib/communities/limits";
import { communityHref } from "@/lib/communities/paths";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Editar comunidade · Sapimo",
};

export default async function EditarComunidadePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isCommunitySlug(slug)) notFound();

  const viewer = await requireDashboardViewer();
  const community = await getCommunity(slug, viewer.userId);
  if (!community) notFound();
  if (community.viewerRole !== "owner") redirect(communityHref(slug));

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="comunidades">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={communityHref(slug)} label={community.name} />
        <CommunityForm
          mode="edit"
          slug={slug}
          initial={{
            name: community.name,
            description: community.description,
            coverImage: community.coverImage,
            avatarImage: community.avatarImage,
            categories: community.categories,
          }}
        />
      </div>
    </DashboardShell>
  );
}

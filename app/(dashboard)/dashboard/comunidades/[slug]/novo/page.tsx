import { notFound } from "next/navigation";
import { CommunityBackLink } from "@/components/communities/back-link";
import { MembershipButton } from "@/components/communities/membership-button";
import { TopicForm } from "@/components/communities/topic-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { isMember } from "@/lib/communities/access";
import { getCommunity } from "@/lib/communities/dal";
import { isCommunitySlug } from "@/lib/communities/limits";
import { communityHref } from "@/lib/communities/paths";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Novo tópico · Sapimo",
};

export default async function NovoTopicoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isCommunitySlug(slug)) notFound();

  const viewer = await requireDashboardViewer();
  const community = await getCommunity(slug, viewer.userId);
  if (!community) notFound();

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="comunidades">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={communityHref(slug)} label={community.name} />
        {isMember(community.viewerRole) ? (
          <TopicForm slug={slug} />
        ) : (
          <section className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5">
            <h1 className="text-2xl font-medium tracking-tight text-ink">Novo tópico</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Entre na comunidade para abrir um tópico.
            </p>
            <div className="mt-5">
              <MembershipButton slug={slug} role={community.viewerRole} />
            </div>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}

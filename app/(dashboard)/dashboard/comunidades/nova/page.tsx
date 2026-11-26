import { CommunityBackLink } from "@/components/communities/back-link";
import { CommunityForm } from "@/components/communities/community-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { countCreatedCommunities } from "@/lib/communities/dal";
import { COMMUNITY_CREATE_LIMIT } from "@/lib/communities/limits";
import { COMUNIDADES_HREF } from "@/lib/dashboard/section";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Criar comunidade · Sapimo",
};

export default async function NovaComunidadePage() {
  const viewer = await requireDashboardViewer();
  const createdCount = await countCreatedCommunities(viewer.userId);
  const canCreate = createdCount < COMMUNITY_CREATE_LIMIT;

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="comunidades">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={COMUNIDADES_HREF} label="Comunidades" />
        {canCreate ? (
          <CommunityForm mode="create" />
        ) : (
          <section className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5">
            <h1 className="text-2xl font-medium tracking-tight text-ink">Criar comunidade</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Você já criou {COMMUNITY_CREATE_LIMIT} comunidades. Apague uma para abrir outra.
            </p>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}

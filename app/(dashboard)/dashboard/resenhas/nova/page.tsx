import { CommunityBackLink } from "@/components/communities/back-link";
import { ReviewClubForm } from "@/components/review-clubs/club-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { RESENHAS_HREF } from "@/lib/dashboard/section";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { countCreatedReviewClubs } from "@/lib/review-clubs/dal";
import { REVIEW_CLUB_CREATE_LIMIT } from "@/lib/review-clubs/limits";

export const metadata = {
  title: "Criar clube de resenhas · Sapimo",
};

export default async function NovoClubeDeResenhasPage() {
  const viewer = await requireDashboardViewer();
  const createdCount = await countCreatedReviewClubs(viewer.userId);
  const canCreate = createdCount < REVIEW_CLUB_CREATE_LIMIT;

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="resenhas">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <CommunityBackLink href={RESENHAS_HREF} label="Clube de Resenhas" />
        {canCreate ? (
          <ReviewClubForm mode="create" />
        ) : (
          <section className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5">
            <h1 className="text-2xl font-medium tracking-tight text-ink">Criar clube</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Você já criou {REVIEW_CLUB_CREATE_LIMIT} clubes de resenhas. Apague um para abrir outro.
            </p>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}

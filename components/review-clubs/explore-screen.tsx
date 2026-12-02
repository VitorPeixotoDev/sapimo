import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { BackToTop } from "@/components/communities/back-to-top";
import { SectionFrame } from "@/components/dashboard/section-frame";
import { RESENHAS_HREF } from "@/lib/dashboard/section";
import { REVIEW_CLUB_CREATE_LIMIT } from "@/lib/review-clubs/limits";
import { RESENHAS_NOVA_HREF, reviewClubHref, reviewClubsExploreHref } from "@/lib/review-clubs/paths";
import { followersLabel, reviewsLabel } from "@/lib/review-clubs/text";
import type { ReviewClubCard, ReviewClubExploreFilter } from "@/lib/review-clubs/types";
import { cn } from "@/lib/utils";

export function ReviewClubExploreScreen({
  query,
  filter,
  clubs,
  canCreate,
}: {
  query: string;
  filter: ReviewClubExploreFilter;
  clubs: ReviewClubCard[];
  canCreate: boolean;
}) {
  return (
    <div className="px-4 py-6 md:px-0 md:py-0">
      <SectionFrame
        kicker="Ler"
        title="Clube de Resenhas"
        subtitle="Clubes de leitores para publicar resenhas, seguir e conversar."
        action={
          canCreate ? (
            <Link
              href={RESENHAS_NOVA_HREF}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper"
            >
              <Plus className="size-4" strokeWidth={1.8} />
              Criar clube
            </Link>
          ) : (
            <p className="max-w-48 text-sm leading-relaxed text-ink/55">
              Você já criou {REVIEW_CLUB_CREATE_LIMIT} clubes de resenhas.
            </p>
          )
        }
      >
        <form action={RESENHAS_HREF} className="flex flex-col gap-3 sm:flex-row">
          {filter === "minhas" ? <input type="hidden" name="filtro" value="minhas" /> : null}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar clubes de resenhas</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/40"
              strokeWidth={1.6}
            />
            <input
              name="q"
              defaultValue={query}
              placeholder="Buscar por nome ou descrição"
              className="h-12 w-full rounded-2xl border border-ink/15 bg-white/80 pr-4 pl-11 text-sm text-ink outline-none"
            />
          </label>
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-ink/15 bg-white/80 px-5 text-sm font-medium text-ink"
          >
            Buscar
          </button>
        </form>

        <div className="mt-4 flex gap-2">
          <FilterChip href={reviewClubsExploreHref(query, "todas")} current={filter === "todas"}>
            Todas
          </FilterChip>
          <FilterChip href={reviewClubsExploreHref(query, "minhas")} current={filter === "minhas"}>
            Minhas
          </FilterChip>
        </div>

        {clubs.length === 0 ? (
          <p className="mt-6 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65 shadow-sm shadow-black/5 backdrop-blur-md">
            {filter === "minhas"
              ? "Você ainda não segue nenhum clube de resenhas."
              : query
                ? "Nenhum clube encontrado com essa busca."
                : "Nenhum clube de resenhas foi criado ainda. O primeiro pode ser o seu."}
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {clubs.map((club) => (
              <li key={club.id}>
                <Link
                  href={reviewClubHref(club.slug)}
                  className="block rounded-[28px] border border-white/60 bg-white/75 p-5 shadow-sm shadow-black/5 transition hover:bg-white"
                >
                  <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                    Clube de resenhas
                  </p>
                  <h2 className="mt-2 truncate text-base font-medium text-ink">{club.name}</h2>
                  <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-relaxed text-ink/60">
                    {club.description || "Sem descrição."}
                  </p>
                  <p className="mt-3 text-xs text-ink/45">
                    {followersLabel(club.followerCount)} · {reviewsLabel(club.reviewCount)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SectionFrame>
      <BackToTop />
    </div>
  );
}

function FilterChip({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: string;
}) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "inline-flex h-9 items-center rounded-full px-4 text-sm",
        current ? "bg-ink text-paper" : "border border-ink/10 bg-white/70 text-ink/70",
      )}
    >
      {children}
    </Link>
  );
}

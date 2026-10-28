import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { CategoryMarks } from "@/components/communities/category-marks";
import { BackToTop } from "@/components/communities/back-to-top";
import { CommunityShareButton } from "@/components/communities/community-share-button";
import { NoticeBadge } from "@/components/dashboard/notice-badge";
import { SectionFrame } from "@/components/dashboard/section-frame";
import { COMUNIDADES_NOVA_HREF, communityHref, exploreHref } from "@/lib/communities/paths";
import { COMMUNITY_CREATE_LIMIT } from "@/lib/communities/limits";
import { membersLabel } from "@/lib/communities/text";
import type { CommunityCard, CommunityExploreFilter } from "@/lib/communities/types";
import { COMUNIDADES_HREF } from "@/lib/dashboard/section";
import { cn } from "@/lib/utils";

export function ExploreScreen({
  query,
  filter,
  communities,
  canCreate,
}: {
  query: string;
  filter: CommunityExploreFilter;
  communities: CommunityCard[];
  canCreate: boolean;
}) {
  return (
    <div className="px-4 py-6 md:px-0 md:py-0">
      <SectionFrame
        kicker="Ler"
        title="Comunidades"
        subtitle="Fóruns para conversar sobre livros, escrita e leitura."
        action={
          canCreate ? (
            <Link
              href={COMUNIDADES_NOVA_HREF}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper"
            >
              <Plus className="size-4" strokeWidth={1.8} />
              Criar comunidade
            </Link>
          ) : (
            <p className="max-w-48 text-sm leading-relaxed text-ink/55">
              Você já criou {COMMUNITY_CREATE_LIMIT} comunidades.
            </p>
          )
        }
      >
        <form action={COMUNIDADES_HREF} className="flex flex-col gap-3 sm:flex-row">
          {filter === "minhas" ? <input type="hidden" name="filtro" value="minhas" /> : null}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar comunidades</span>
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
          <FilterChip href={exploreHref(query, "todas")} current={filter === "todas"}>
            Todas
          </FilterChip>
          <FilterChip href={exploreHref(query, "minhas")} current={filter === "minhas"}>
            Minhas
          </FilterChip>
        </div>

        {communities.length === 0 ? (
          <p className="mt-6 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65 shadow-sm shadow-black/5 backdrop-blur-md">
            {filter === "minhas"
              ? "Você ainda não participa de nenhuma comunidade."
              : query
                ? "Nenhuma comunidade encontrada com essa busca."
                : "Nenhuma comunidade foi criada ainda. A primeira pode ser a sua."}
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {communities.map((community) => (
              <li key={community.id}>
                <CommunityCardView community={community} />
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

function CommunityCardView({ community }: { community: CommunityCard }) {
  const initial = community.name.slice(0, 1).toUpperCase() || "C";

  return (
    <div className="relative">
      <Link
        href={communityHref(community.slug)}
        className="block overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5 transition hover:bg-white"
      >
        <div className="relative z-0 h-28 bg-[linear-gradient(135deg,#e4dfd4_0%,#f7f4ee_55%,#d7cfc3_100%)]">
          {community.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={community.coverImage} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <div className="px-4 pb-4">
          <div className="relative z-10 -mt-6">
            {community.avatarImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={community.avatarImage}
                alt=""
                className="size-12 rounded-full border-2 border-white bg-white object-cover shadow-sm"
              />
            ) : (
              <span className="flex size-12 items-center justify-center rounded-full border-2 border-white bg-[#f3efe6] text-lg font-medium text-ink shadow-sm">
                {initial}
              </span>
            )}
          </div>
          <h2 className="mt-3 truncate text-base font-medium text-ink">{community.name}</h2>
          <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-relaxed text-ink/60">
            {community.description || "Sem descrição."}
          </p>
          <CategoryMarks categories={community.categories} />
          <div className="mt-3 flex items-center gap-2 pr-12">
            <p className="text-xs text-ink/45">{membersLabel(community.memberCount)}</p>
            <NoticeBadge
              count={community.noticeCount}
              area="nesta comunidade"
              noun="notificação"
            />
          </div>
        </div>
      </Link>
      <CommunityShareButton
        slug={community.slug}
        name={community.name}
        description={community.description}
        className="absolute right-3 bottom-3 size-9 bg-white"
      />
    </div>
  );
}

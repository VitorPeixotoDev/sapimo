import Link from "next/link";
import { Plus } from "lucide-react";
import { CategoryMarks } from "@/components/communities/category-marks";
import { CommunityShareButton } from "@/components/communities/community-share-button";
import { SectionFrame } from "@/components/dashboard/section-frame";
import { NoticeBadge } from "@/components/dashboard/notice-badge";
import { COMMUNITY_CREATE_LIMIT } from "@/lib/communities/limits";
import { COMUNIDADES_NOVA_HREF, communityHref, editCommunityHref } from "@/lib/communities/paths";
import { membersLabel, topicsLabel } from "@/lib/communities/text";
import type { OwnedCommunity } from "@/lib/communities/types";

export function ManageScreen({
  communities,
  canCreate,
}: {
  communities: OwnedCommunity[];
  canCreate: boolean;
}) {
  return (
    <div className="px-4 py-6 md:px-0 md:py-0">
      <SectionFrame
        kicker="Presença"
        title="Suas comunidades"
        subtitle={`As comunidades que você criou. Você pode manter até ${COMMUNITY_CREATE_LIMIT}, com membros, tópicos e moderação.`}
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
              Você já criou {COMMUNITY_CREATE_LIMIT} comunidades. Apague uma para abrir outra.
            </p>
          )
        }
      >
        {communities.length === 0 ? (
          <p className="rounded-[28px] border border-dashed border-ink/15 bg-white/40 px-5 py-8 text-sm leading-relaxed text-ink/65">
            Nenhuma comunidade criada ainda. A primeira fica sob o seu cuidado.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {communities.map((community) => (
              <li key={community.id}>
                <OwnedCommunityRow community={community} />
              </li>
            ))}
          </ul>
        )}
      </SectionFrame>
    </div>
  );
}

function OwnedCommunityRow({ community }: { community: OwnedCommunity }) {
  const initial = community.name.slice(0, 1).toUpperCase() || "C";

  return (
    <article className="overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5">
      <div className="flex flex-col sm:flex-row">
        <div className="relative z-0 h-32 shrink-0 bg-[linear-gradient(135deg,#e4dfd4_0%,#f7f4ee_55%,#d7cfc3_100%)] sm:h-auto sm:w-44">
          {community.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={community.coverImage} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            {community.avatarImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={community.avatarImage}
                alt=""
                className="relative z-10 -mt-10 size-12 shrink-0 rounded-full border-2 border-white bg-white object-cover shadow-sm sm:mt-0"
              />
            ) : (
              <span className="relative z-10 -mt-10 flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#f3efe6] text-lg font-medium text-ink shadow-sm sm:mt-0">
                {initial}
              </span>
            )}
            <div className="min-w-0 pt-1 sm:pt-0">
              <h2 className="truncate text-lg font-medium tracking-tight text-ink">
                {community.name}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink/45">
                <span>
                  {membersLabel(community.memberCount)} · {topicsLabel(community.topicCount)}
                </span>
                <NoticeBadge
                  count={community.noticeCount}
                  area="nesta comunidade"
                  noun="notificação"
                />
              </p>
            </div>
          </div>
          <p className="line-clamp-2 text-sm leading-relaxed text-ink/65">
            {community.description || "Sem descrição."}
          </p>
          <CategoryMarks categories={community.categories} />
          <div className="flex flex-wrap gap-2">
            <Link
              href={communityHref(community.slug)}
              className="inline-flex h-10 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper"
            >
              Abrir
            </Link>
            <Link
              href={editCommunityHref(community.slug)}
              className="inline-flex h-10 items-center rounded-2xl border border-ink/15 bg-white/80 px-4 text-sm font-medium text-ink"
            >
              Editar
            </Link>
            <CommunityShareButton
              slug={community.slug}
              name={community.name}
              description={community.description}
              className="size-10"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

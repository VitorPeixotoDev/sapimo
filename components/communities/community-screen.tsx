import Link from "next/link";
import { Lock, MessageSquare, Pin, Plus } from "lucide-react";
import { AuthorLink } from "@/components/dashboard/author-link";
import { CategoryMarks } from "@/components/communities/category-marks";
import { MemberActions } from "@/components/communities/member-actions";
import { MembershipButton } from "@/components/communities/membership-button";
import { isMember } from "@/lib/communities/access";
import { editCommunityHref, newTopicHref, topicHref } from "@/lib/communities/paths";
import {
  formatCommunityDate,
  membersLabel,
  repliesLabel,
  roleLabel,
} from "@/lib/communities/text";
import type {
  CommunityDetail,
  CommunityMemberView,
  CommunityTopicItem,
} from "@/lib/communities/types";
import { COMUNIDADE_HREF } from "@/lib/dashboard/section";
import { cn } from "@/lib/utils";

export function CommunityScreen({
  community,
  topics,
  hasMoreTopics,
  members,
}: {
  community: CommunityDetail;
  topics: CommunityTopicItem[];
  hasMoreTopics: boolean;
  members: CommunityMemberView[];
}) {
  const joined = isMember(community.viewerRole);
  const initial = community.name.slice(0, 1).toUpperCase() || "C";

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl px-4 pb-10 md:px-0">
      <header className="overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5">
        <div className="relative z-0 h-40 bg-[linear-gradient(135deg,#e4dfd4_0%,#f7f4ee_55%,#d7cfc3_100%)] sm:h-52">
          {community.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={community.coverImage}
              alt=""
              className="size-full object-cover"
            />
          ) : null}
        </div>
        <div className="px-4 pb-5 sm:px-6">
          <div className="relative z-10 -mt-8 flex items-end justify-between gap-3 sm:-mt-10">
            {community.avatarImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={community.avatarImage}
                alt=""
                className="size-16 shrink-0 rounded-full border-[3px] border-white bg-white object-cover shadow-sm sm:size-20"
              />
            ) : (
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full border-[3px] border-white bg-[#f3efe6] text-2xl font-medium text-ink shadow-sm sm:size-20">
                {initial}
              </span>
            )}
            <MembershipButton slug={community.slug} role={community.viewerRole} />
          </div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
                Comunidade
              </p>
              <h1 className="mt-1 text-3xl font-medium tracking-tight break-words text-ink">{community.name}</h1>
            </div>
            {community.viewerRole === "owner" ? (
              <div className="flex shrink-0 items-center gap-4">
                <Link
                  href={COMUNIDADE_HREF}
                  className="text-sm text-ink/60 underline-offset-4 hover:underline"
                >
                  Suas comunidades
                </Link>
                <Link
                  href={editCommunityHref(community.slug)}
                  className="text-sm text-ink/60 underline-offset-4 hover:underline"
                >
                  Editar
                </Link>
              </div>
            ) : null}
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/70">
            {community.description || "Este espaço ainda não tem uma descrição."}
          </p>
          <CategoryMarks categories={community.categories} />
          <p className="mt-3 text-xs text-ink/45">{membersLabel(community.memberCount)}</p>
        </div>
      </header>

      <div className="mt-6 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <section>
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-lg font-medium text-ink">Tópicos</h2>
            {joined ? (
              <Link
                href={newTopicHref(community.slug)}
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-ink px-4 text-sm font-medium text-paper"
              >
                <Plus className="size-4" strokeWidth={1.8} />
                Novo tópico
              </Link>
            ) : (
              <p className="text-sm text-ink/55">Participe para abrir um tópico.</p>
            )}
          </div>

          {topics.length === 0 ? (
            <p className="mt-4 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65">
              Nenhum tópico por aqui. A conversa começa com a primeira mensagem.
            </p>
          ) : (
            <ul className="mt-4 overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5">
              {topics.map((topic, index) => (
                <li key={topic.id} className={index > 0 ? "border-t border-ink/10" : undefined}>
                  <Link
                    href={topicHref(community.slug, topic.id)}
                    className={cn(
                      "flex gap-3 px-4 py-3.5 transition hover:bg-white",
                      topic.isPinned && "bg-[#f6f1e6]",
                    )}
                  >
                    <span className="mt-0.5 text-ink/45">
                      {topic.isPinned ? (
                        <Pin className="size-4" strokeWidth={1.6} />
                      ) : topic.isLocked ? (
                        <Lock className="size-4" strokeWidth={1.6} />
                      ) : (
                        <MessageSquare className="size-4" strokeWidth={1.6} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        {topic.isPinned ? (
                          <span className="text-[10px] font-medium tracking-[0.16em] text-ink/45 uppercase">
                            Fixado
                          </span>
                        ) : null}
                        {topic.isLocked ? (
                          <span className="text-[10px] font-medium tracking-[0.16em] text-ink/45 uppercase">
                            Trancado
                          </span>
                        ) : null}
                        <span className="truncate text-sm font-medium text-ink">{topic.title}</span>
                      </span>
                      <span className="mt-1 block text-xs text-ink/50">
                        {topic.author.name} · {repliesLabel(topic.replyCount)} ·{" "}
                        {formatCommunityDate(topic.updatedAt)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {hasMoreTopics ? (
            <p className="mt-3 text-xs text-ink/45">
              A lista mostra os tópicos mais recentes.
            </p>
          ) : null}
        </section>

        <aside className="h-fit rounded-[28px] border border-white/60 bg-white/75 p-4 shadow-sm shadow-black/5">
          <h2 className="text-sm font-medium text-ink">Membros</h2>
          <ul className="mt-3 space-y-3">
            {members.map((member) => (
              <li key={member.userId} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <AuthorLink authorId={member.userId} name={member.name} image={member.image} />
                  <span className="shrink-0 text-[11px] text-ink/45">{roleLabel(member.role)}</span>
                </div>
                {community.viewerRole === "owner" && member.role !== "owner" ? (
                  <MemberActions slug={community.slug} userId={member.userId} role={member.role} />
                ) : null}
              </li>
            ))}
          </ul>
          {community.memberCount > members.length ? (
            <p className="mt-3 text-xs text-ink/45">
              Mostrando {members.length} de {community.memberCount}.
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

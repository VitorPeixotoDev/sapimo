"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Pin } from "lucide-react";
import { AuthorLink } from "@/components/dashboard/author-link";
import { canEditPost, canModerate, isMember } from "@/lib/communities/access";
import { REPLY_CONTENT_MAX, TOPIC_CONTENT_MAX, TOPIC_TITLE_MAX } from "@/lib/communities/limits";
import { communityHref } from "@/lib/communities/paths";
import { formatCommunityDate, wasEdited } from "@/lib/communities/text";
import type {
  CommunityDetail,
  CommunityReplyView,
  CommunityTopicDetail,
} from "@/lib/communities/types";
import {
  createReply,
  deleteReply,
  deleteTopic,
  toggleLockTopic,
  togglePinTopic,
  updateReply,
  updateTopic,
} from "@/src/actions/communities";

export function TopicDiscussion({
  viewerId,
  community,
  topic,
  replies,
}: {
  viewerId: string;
  community: CommunityDetail;
  topic: CommunityTopicDetail;
  replies: CommunityReplyView[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [title, setTitle] = useState(topic.title);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState("");

  const moderator = canModerate(community.viewerRole);
  const member = isMember(community.viewerRole);

  function run(
    key: string,
    action: Promise<{ ok: true; slug?: string } | { ok: false; error: string }>,
    after?: "refresh" | "leave",
  ) {
    setPending(key);
    setError(null);
    void action.then((result) => {
      setPending(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(null);
      setConfirmDelete(null);
      if (key === "reply") setReply("");
      if (after === "leave") {
        router.push(communityHref(community.slug));
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <article className="rounded-[28px] border border-white/60 bg-white/75 p-5 shadow-sm shadow-black/5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              {topic.isPinned ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium tracking-[0.16em] text-ink/45 uppercase">
                  <Pin className="size-3" /> Fixado
                </span>
              ) : null}
              {topic.isLocked ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium tracking-[0.16em] text-ink/45 uppercase">
                  <Lock className="size-3" /> Trancado
                </span>
              ) : null}
            </div>
            {editing === topic.id ? (
              <input
                value={title}
                maxLength={TOPIC_TITLE_MAX}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-2 h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-lg text-ink outline-none"
              />
            ) : (
              <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink sm:text-3xl">
                {topic.title}
              </h1>
            )}
          </div>
          {moderator ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => run("pin", togglePinTopic(topic.id))}
                className="rounded-full border border-ink/10 bg-white/80 px-3 py-1.5 text-xs text-ink disabled:opacity-40"
              >
                {topic.isPinned ? "Desafixar" : "Fixar"}
              </button>
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => run("lock", toggleLockTopic(topic.id))}
                className="rounded-full border border-ink/10 bg-white/80 px-3 py-1.5 text-xs text-ink disabled:opacity-40"
              >
                {topic.isLocked ? "Reabrir" : "Trancar"}
              </button>
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
          <AuthorLink authorId={topic.author.id} name={topic.author.name} image={topic.author.image} />
          <span className="text-xs text-ink/45">{formatCommunityDate(topic.createdAt)}</span>
          {wasEdited(topic.createdAt, topic.updatedAt) ? (
            <span className="text-xs text-ink/40">editado</span>
          ) : null}
        </div>

        {editing === topic.id ? (
          <textarea
            value={draft}
            maxLength={TOPIC_CONTENT_MAX}
            rows={8}
            onChange={(event) => setDraft(event.target.value)}
            className="mt-4 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
          />
        ) : (
          <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-ink/80">
            {topic.content}
          </p>
        )}

        {canEditPost(community.viewerRole, topic.author.id, viewerId) ? (
          <PostControls
            editing={editing === topic.id}
            confirming={confirmDelete === topic.id}
            pending={pending === `topic-${topic.id}` || pending === "delete-topic"}
            onEdit={() => {
              setEditing(topic.id);
              setTitle(topic.title);
              setDraft(topic.content);
              setConfirmDelete(null);
            }}
            onCancel={() => setEditing(null)}
            onSave={() =>
              run(`topic-${topic.id}`, updateTopic(topic.id, title, draft), "refresh")
            }
            onAskDelete={() => setConfirmDelete(topic.id)}
            onCancelDelete={() => setConfirmDelete(null)}
            onDelete={() => run("delete-topic", deleteTopic(topic.id), "leave")}
          />
        ) : null}
      </article>

      <section className="space-y-3">
        {replies.map((item, index) => (
          <article
            key={item.id}
            className="rounded-[28px] border border-white/60 bg-white/70 p-5 shadow-sm shadow-black/5"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs text-ink/35">#{index + 1}</span>
              <AuthorLink authorId={item.author.id} name={item.author.name} image={item.author.image} />
              <span className="text-xs text-ink/45">{formatCommunityDate(item.createdAt)}</span>
              {wasEdited(item.createdAt, item.updatedAt) ? (
                <span className="text-xs text-ink/40">editado</span>
              ) : null}
            </div>
            {editing === item.id ? (
              <textarea
                value={draft}
                maxLength={REPLY_CONTENT_MAX}
                rows={5}
                onChange={(event) => setDraft(event.target.value)}
                className="mt-3 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
              />
            ) : (
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-ink/80">
                {item.content}
              </p>
            )}
            {canEditPost(community.viewerRole, item.author.id, viewerId) ? (
              <PostControls
                editing={editing === item.id}
                confirming={confirmDelete === item.id}
                pending={pending === item.id}
                onEdit={() => {
                  setEditing(item.id);
                  setDraft(item.content);
                  setConfirmDelete(null);
                }}
                onCancel={() => setEditing(null)}
                onSave={() => run(item.id, updateReply(item.id, draft))}
                onAskDelete={() => setConfirmDelete(item.id)}
                onCancelDelete={() => setConfirmDelete(null)}
                onDelete={() => run(item.id, deleteReply(item.id))}
              />
            ) : null}
          </article>
        ))}
      </section>

      {topic.isLocked ? (
        <p className="rounded-3xl border border-white/60 bg-white/70 px-5 py-4 text-sm text-ink/65">
          Este tópico está trancado. Novas respostas estão pausadas.
        </p>
      ) : member ? (
        <form
          className="rounded-[28px] border border-white/60 bg-white/75 p-5 shadow-sm shadow-black/5"
          onSubmit={(event) => {
            event.preventDefault();
            run("reply", createReply(topic.id, reply));
          }}
        >
          <label className="text-sm font-medium text-ink" htmlFor="topic-reply">
            Responder
          </label>
          <textarea
            id="topic-reply"
            value={reply}
            maxLength={REPLY_CONTENT_MAX}
            rows={4}
            onChange={(event) => setReply(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
          />
          <button
            type="submit"
            disabled={pending !== null || reply.trim().length < 1}
            className="mt-3 inline-flex h-11 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-40"
          >
            {pending === "reply" ? <Loader2 className="size-4 animate-spin" /> : "Enviar resposta"}
          </button>
        </form>
      ) : (
        <p className="rounded-3xl border border-white/60 bg-white/70 px-5 py-4 text-sm text-ink/65">
          Participe da comunidade para responder.
        </p>
      )}

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}

function PostControls({
  editing,
  confirming,
  pending,
  onEdit,
  onCancel,
  onSave,
  onAskDelete,
  onCancelDelete,
  onDelete,
}: {
  editing: boolean;
  confirming: boolean;
  pending: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap gap-3 text-xs">
      {editing ? (
        <>
          <button type="button" disabled={pending} onClick={onSave} className="font-medium text-ink">
            {pending ? "Salvando…" : "Salvar"}
          </button>
          <button type="button" onClick={onCancel} className="text-ink/55">
            Cancelar
          </button>
        </>
      ) : (
        <button type="button" onClick={onEdit} className="text-ink/55">
          Editar
        </button>
      )}
      {confirming ? (
        <>
          <button type="button" disabled={pending} onClick={onDelete} className="text-red-700">
            Confirmar exclusão
          </button>
          <button type="button" onClick={onCancelDelete} className="text-ink/55">
            Cancelar
          </button>
        </>
      ) : (
        <button type="button" onClick={onAskDelete} className="text-red-700">
          Apagar
        </button>
      )}
    </div>
  );
}

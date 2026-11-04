"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Loader2, Lock, Pin } from "lucide-react";
import { ReplyGif, ReplyGifField } from "@/components/communities/reply-gif-field";
import { AuthorLink } from "@/components/dashboard/author-link";
import { canEditPost, canModerate, isMember } from "@/lib/communities/access";
import { REPLY_CONTENT_MAX, TOPIC_CONTENT_MAX, TOPIC_TITLE_MAX } from "@/lib/communities/limits";
import { communityHref } from "@/lib/communities/paths";
import { formatCommunityDate, wasEdited } from "@/lib/communities/text";
import { cn } from "@/lib/utils";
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
  toggleReplyLike,
  updateReply,
  updateTopic,
} from "@/src/actions/communities";

const REPLY_INDENT_CAP = 4;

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
  const [replyGif, setReplyGif] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [nestedReply, setNestedReply] = useState("");
  const [nestedGif, setNestedGif] = useState<string | null>(null);
  const [likes, setLikes] = useState<Record<string, { liked: boolean; count: number }>>({});

  useEffect(() => {
    setLikes({});
  }, [replies]);

  const moderator = canModerate(community.viewerRole);
  const member = isMember(community.viewerRole);

  function likeOf(item: CommunityReplyView) {
    return likes[item.id] ?? { liked: item.likedByViewer, count: item.likeCount };
  }

  function like(item: CommunityReplyView) {
    const current = likeOf(item);
    const optimistic = {
      liked: !current.liked,
      count: Math.max(0, current.count + (current.liked ? -1 : 1)),
    };
    setLikes((map) => ({ ...map, [item.id]: optimistic }));
    setPending(`like:${item.id}`);
    setError(null);
    void toggleReplyLike(item.id).then((result) => {
      setPending(null);
      if (!result.ok) {
        setLikes((map) => {
          const next = { ...map };
          delete next[item.id];
          return next;
        });
        setError(result.error);
        return;
      }
      setLikes((map) => ({
        ...map,
        [item.id]: { liked: result.liked, count: result.likeCount },
      }));
      router.refresh();
    });
  }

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
      if (key === "reply" || key.startsWith("reply:")) {
        setReply("");
        setReplyGif(null);
        setNestedReply("");
        setNestedGif(null);
        setReplyTo(null);
      }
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
              <h1 className="mt-2 text-2xl font-medium tracking-tight break-words text-ink sm:text-3xl">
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

      <section className="min-w-0 space-y-3">
        {replies.map((item) => (
          <ReplyThread
            key={item.id}
            item={item}
            depth={0}
            viewerId={viewerId}
            community={community}
            member={member}
            locked={topic.isLocked}
            editing={editing}
            draft={draft}
            confirmDelete={confirmDelete}
            pending={pending}
            replyTo={replyTo}
            nestedReply={nestedReply}
            likeOf={likeOf}
            onLike={like}
            onDraft={setDraft}
            onEdit={(id, content) => {
              setEditing(id);
              setDraft(content);
              setConfirmDelete(null);
            }}
            onCancelEdit={() => setEditing(null)}
            onSave={(id) => run(id, updateReply(id, draft))}
            onAskDelete={setConfirmDelete}
            onCancelDelete={() => setConfirmDelete(null)}
            onDelete={(id) => run(id, deleteReply(id))}
            onStartReply={(id) => {
              setReplyTo(id);
              setNestedReply("");
              setNestedGif(null);
              setError(null);
            }}
            onCancelReply={() => {
              setReplyTo(null);
              setNestedReply("");
              setNestedGif(null);
            }}
            onNestedReply={setNestedReply}
            nestedGif={nestedGif}
            onNestedGif={setNestedGif}
            onError={setError}
            onPublishReply={(id) =>
              run(`reply:${id}`, createReply(topic.id, nestedReply, id, nestedGif))
            }
          />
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
            run("reply", createReply(topic.id, reply, null, replyGif));
          }}
        >
          <label className="text-sm font-medium text-ink" htmlFor="topic-reply">
            Responder ao tópico
          </label>
          <textarea
            id="topic-reply"
            value={reply}
            maxLength={REPLY_CONTENT_MAX}
            rows={4}
            onChange={(event) => setReply(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
          />
          <ReplyGifField
            gif={replyGif}
            disabled={pending !== null}
            onChange={setReplyGif}
            onError={setError}
          />
          <button
            type="submit"
            disabled={pending !== null || (reply.trim().length < 1 && !replyGif)}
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

function ReplyThread({
  item,
  depth,
  viewerId,
  community,
  member,
  locked,
  editing,
  draft,
  confirmDelete,
  pending,
  replyTo,
  nestedReply,
  likeOf,
  onLike,
  onDraft,
  onEdit,
  onCancelEdit,
  onSave,
  onAskDelete,
  onCancelDelete,
  onDelete,
  onStartReply,
  onCancelReply,
  onNestedReply,
  nestedGif,
  onNestedGif,
  onError,
  onPublishReply,
}: {
  item: CommunityReplyView;
  depth: number;
  viewerId: string;
  community: CommunityDetail;
  member: boolean;
  locked: boolean;
  editing: string | null;
  draft: string;
  confirmDelete: string | null;
  pending: string | null;
  replyTo: string | null;
  nestedReply: string;
  likeOf: (item: CommunityReplyView) => { liked: boolean; count: number };
  onLike: (item: CommunityReplyView) => void;
  onDraft: (value: string) => void;
  onEdit: (id: string, content: string) => void;
  onCancelEdit: () => void;
  onSave: (id: string) => void;
  onAskDelete: (id: string) => void;
  onCancelDelete: () => void;
  onDelete: (id: string) => void;
  onStartReply: (id: string) => void;
  onCancelReply: () => void;
  onNestedReply: (value: string) => void;
  nestedGif: string | null;
  onNestedGif: (gif: string | null) => void;
  onError: (message: string) => void;
  onPublishReply: (id: string) => void;
}) {
  const like = likeOf(item);
  const nested = depth > 0 && depth <= REPLY_INDENT_CAP;
  const canEdit = canEditPost(community.viewerRole, item.author.id, viewerId);

  return (
    <div className={cn("min-w-0", nested && "ml-3 border-l border-ink/10 pl-3 sm:ml-4")}>
      <article
        className={cn(
          "min-w-0 rounded-[28px] border border-white/60 bg-white/70 shadow-sm shadow-black/5",
          depth === 0 ? "p-5" : "p-4",
        )}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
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
            onChange={(event) => onDraft(event.target.value)}
            className="mt-3 w-full min-w-0 rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
          />
        ) : item.content ? (
          <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-ink/80">
            {item.content}
          </p>
        ) : null}
        {item.gifUpdatedAt ? <ReplyGif replyId={item.id} updatedAt={item.gifUpdatedAt} /> : null}
        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          {member ? (
            <button
              type="button"
              aria-pressed={like.liked}
              aria-label={like.liked ? "Descurtir" : "Curtir"}
              disabled={pending !== null}
              onClick={() => onLike(item)}
              className={cn(
                "inline-flex items-center gap-1.5 text-xs text-ink/55 disabled:opacity-40",
                like.liked && "text-ink",
              )}
            >
              {pending === `like:${item.id}` ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Heart className={cn("size-3.5", like.liked && "fill-current")} strokeWidth={1.7} />
              )}
              <span className="tabular-nums">{like.count}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-ink/45">
              <Heart className="size-3.5" strokeWidth={1.7} />
              <span className="tabular-nums">{like.count}</span>
            </span>
          )}
          {member && !locked ? (
            replyTo === item.id ? (
              <button type="button" onClick={onCancelReply} className="text-xs text-ink/55">
                Cancelar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStartReply(item.id)}
                className="text-xs font-medium text-ink/55"
              >
                Responder
              </button>
            )
          ) : null}
        </div>
        {canEdit && confirmDelete === item.id && item.replies.length > 0 ? (
          <p className="mt-3 text-xs text-ink/55">
            Apagar também remove as respostas abaixo desta.
          </p>
        ) : null}
        {canEdit ? (
          <PostControls
            editing={editing === item.id}
            confirming={confirmDelete === item.id}
            pending={pending === item.id}
            onEdit={() => onEdit(item.id, item.content)}
            onCancel={onCancelEdit}
            onSave={() => onSave(item.id)}
            onAskDelete={() => onAskDelete(item.id)}
            onCancelDelete={onCancelDelete}
            onDelete={() => onDelete(item.id)}
          />
        ) : null}
        {replyTo === item.id ? (
          <form
            className="mt-3 min-w-0"
            onSubmit={(event) => {
              event.preventDefault();
              onPublishReply(item.id);
            }}
          >
            <label className="sr-only" htmlFor={`reply-${item.id}`}>
              Responder a {item.author.name}
            </label>
            <textarea
              id={`reply-${item.id}`}
              value={nestedReply}
              maxLength={REPLY_CONTENT_MAX}
              rows={3}
              placeholder={`Responder a ${item.author.name}`}
              onChange={(event) => onNestedReply(event.target.value)}
              className="w-full min-w-0 rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
            />
            <ReplyGifField
              gif={nestedGif}
              disabled={pending !== null}
              onChange={onNestedGif}
              onError={onError}
            />
            <button
              type="submit"
              disabled={pending !== null || (nestedReply.trim().length < 1 && !nestedGif)}
              className="mt-2 inline-flex h-10 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-40"
            >
              {pending === `reply:${item.id}` ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Enviar resposta"
              )}
            </button>
          </form>
        ) : null}
      </article>
      {item.replies.length > 0 ? (
        <div className="mt-3 min-w-0 space-y-3">
          {item.replies.map((child) => (
            <ReplyThread
              key={child.id}
              item={child}
              depth={depth + 1}
              viewerId={viewerId}
              community={community}
              member={member}
              locked={locked}
              editing={editing}
              draft={draft}
              confirmDelete={confirmDelete}
              pending={pending}
              replyTo={replyTo}
              nestedReply={nestedReply}
              likeOf={likeOf}
              onLike={onLike}
              onDraft={onDraft}
              onEdit={onEdit}
              onCancelEdit={onCancelEdit}
              onSave={onSave}
              onAskDelete={onAskDelete}
              onCancelDelete={onCancelDelete}
              onDelete={onDelete}
              onStartReply={onStartReply}
              onCancelReply={onCancelReply}
              onNestedReply={onNestedReply}
              nestedGif={nestedGif}
              onNestedGif={onNestedGif}
              onError={onError}
              onPublishReply={onPublishReply}
            />
          ))}
        </div>
      ) : null}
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

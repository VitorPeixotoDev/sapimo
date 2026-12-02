"use client";

import { useEffect, useLayoutEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, Heart, Loader2, MessageCircle, Share, X } from "lucide-react";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { CLUB_COMMENT_MAX } from "@/lib/club/limits";
import { clubAuthorHref, clubCoverSrc } from "@/lib/club/paths";
import { shareUrl } from "@/lib/site";
import { formatClubTime } from "@/lib/club/text";
import type { ClubCommentView, ClubPostView } from "@/lib/club/types";
import { dashboardScroller } from "@/lib/navigation/place";
import { commentOnClubPost, likeClubPost, shareClubPost } from "@/src/actions/club";
import { cn } from "@/lib/utils";

export type ClubReelEntry = {
  post: ClubPostView;
  authorId: string;
  authorName: string;
  authorImage: string | null;
  profileHref?: string;
  authorHint?: string;
  isOwner: boolean;
  following: boolean;
};

export function ClubPostReel({
  entries,
  viewerId,
  initialId,
  onChange,
  onClose,
  onOpenProfile,
  closeLabel = "Voltar para o clube",
  centerPlainText = false,
}: {
  entries: ClubReelEntry[];
  viewerId: string;
  initialId: string;
  onChange: (post: ClubPostView) => void;
  onClose: () => void;
  onOpenProfile?: () => void;
  closeLabel?: string;
  centerPlainText?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const commentEntry = entries.find((entry) => entry.post.id === commentPostId) ?? null;

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = scroller.querySelector<HTMLElement>(`[data-reel="${CSS.escape(initialId)}"]`);
    if (target) scroller.scrollTop = target.offsetTop;
    // Abre já na postagem escolhida e não reposiciona enquanto o usuário desliza.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const scroller = dashboardScroller();
    const previousBody = document.body.style.overflow;
    const previousDashboard = scroller?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    if (scroller) scroller.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (commentPostId) {
        setCommentPostId(null);
        return;
      }
      onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousBody;
      if (scroller) scroller.style.overflow = previousDashboard;
      window.removeEventListener("keydown", onKey);
    };
  }, [commentPostId, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] h-dvh bg-black text-white">
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 inline-flex size-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md"
      >
        <ArrowLeft className="size-5" />
      </button>
      <div
        ref={scrollerRef}
        className={cn(
          "h-full snap-y snap-mandatory overscroll-y-contain [touch-action:pan-y]",
          commentEntry ? "overflow-hidden" : "overflow-y-auto",
        )}
      >
        {entries.map((entry) => (
          <ReelSlide
            key={entry.post.id}
            entry={entry}
            onChange={onChange}
            onOpenProfile={onOpenProfile}
            centerPlainText={centerPlainText}
            onOpenComments={() => setCommentPostId(entry.post.id)}
          />
        ))}
      </div>
      {commentEntry ? (
        <CommentSheet
          post={commentEntry.post}
          authorName={commentEntry.authorName}
          viewerId={viewerId}
          isOwner={commentEntry.isOwner}
          following={commentEntry.following}
          onChange={onChange}
          onClose={() => setCommentPostId(null)}
        />
      ) : null}
    </div>,
    document.body,
  );
}

function ReelSlide({
  entry,
  onChange,
  onOpenProfile,
  onOpenComments,
  centerPlainText,
}: {
  entry: ClubReelEntry;
  onChange: (post: ClubPostView) => void;
  onOpenProfile?: () => void;
  onOpenComments: () => void;
  centerPlainText: boolean;
}) {
  const { post, authorId, authorName } = entry;
  const [pending, setPending] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleLike() {
    const next = !post.likedByViewer;
    setPending("like");
    setError(null);
    const result = await likeClubPost(post.id, next);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({ ...post, likedByViewer: result.liked, likeCount: result.likeCount });
  }

  async function share() {
    const url = shareUrl(`${clubAuthorHref(authorId)}#post-${post.id}`);
    const payload = { title: authorName, text: post.body.slice(0, 140), url };
    setError(null);
    setPending("share");
    try {
      if (navigator.share) {
        await navigator.share(payload);
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        setPending(null);
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      } catch {
        setPending(null);
        setError("Não foi possível compartilhar.");
        return;
      }
    }
    const result = await shareClubPost(post.id);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({ ...post, shareCount: result.shareCount });
  }

  const actions = (
    <div className="flex items-center gap-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 text-white">
      <ReelAction
        label={post.likedByViewer ? "Descurtir" : "Curtir"}
        count={post.likeCount}
        pressed={post.likedByViewer}
        pending={pending === "like"}
        icon={Heart}
        onClick={() => void toggleLike()}
      />
      <ReelAction
        label="Comentar"
        count={countComments(post)}
        icon={MessageCircle}
        onClick={onOpenComments}
      />
      <ReelAction
        label={copied ? "Link copiado" : "Compartilhar"}
        count={post.shareCount}
        pending={pending === "share"}
        icon={Share}
        onClick={() => void share()}
      />
    </div>
  );

  return (
    <article data-reel={post.id} className="flex h-dvh shrink-0 snap-start flex-col">
      {entry.profileHref ? (
        <ReelAuthorHeader entry={entry} onOpenProfile={onOpenProfile} />
      ) : null}
      {post.hasCover ? (
        <div className={cn("flex min-h-0 flex-1 items-center justify-center px-2", !entry.profileHref && "pt-16")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={clubCoverSrc(post.id, post.updatedAt)}
            alt=""
            draggable={false}
            className="pointer-events-none max-h-full max-w-full object-contain select-none"
          />
        </div>
      ) : (
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-y-auto px-6 [touch-action:pan-y]",
            !centerPlainText && "justify-end",
            !entry.profileHref && "pt-16",
          )}
        >
          <div className={cn("w-full py-6", centerPlainText && "m-auto max-w-lg")}>
            <p className="text-xs text-white/55">{formatClubTime(post.createdAt)}</p>
            <p
              className={cn(
                "mt-2 whitespace-pre-wrap",
                centerPlainText
                  ? "text-justify text-[17px] leading-7 text-white/95"
                  : "text-[15px] leading-6 text-white/90",
              )}
            >
              {post.body}
            </p>
            <p className="sr-only">Postagem de {authorName}</p>
          </div>
        </div>
      )}
      <div className={cn("shrink-0", post.hasCover ? "px-5 pt-4" : "px-6")}>
        {post.hasCover ? (
          <div className="max-h-[30dvh] overflow-y-auto">
            <p className="text-xs text-white/55">{formatClubTime(post.createdAt)}</p>
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-6 text-white/90">{post.body}</p>
            <p className="sr-only">Postagem de {authorName}</p>
          </div>
        ) : null}
        {error ? <p className="mt-2 text-sm text-red-300">{error}</p> : null}
        {actions}
      </div>
    </article>
  );
}

function ReelAuthorHeader({
  entry,
  onOpenProfile,
}: {
  entry: ClubReelEntry;
  onOpenProfile?: () => void;
}) {
  if (!entry.profileHref) return null;
  const initial = entry.authorName.slice(0, 1).toUpperCase() || "A";
  return (
    <div className="flex shrink-0 items-center gap-2 pr-4 pl-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <span className="size-11 shrink-0" aria-hidden />
      <Link
        href={entry.profileHref}
        onClick={onOpenProfile}
        aria-label={`Perfil de ${entry.authorName}, autor`}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full py-1 pr-2 text-left text-white transition hover:bg-white/10"
      >
        {entry.authorImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={entry.authorImage}
            alt=""
            referrerPolicy="no-referrer"
            className="size-9 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-medium">
            {initial}
          </span>
        )}
        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-medium">{entry.authorName}</span>
            <AuthorMark userId={entry.authorId} tone="inverse" />
          </span>
          {entry.authorHint ? (
            <span className="mt-0.5 block truncate text-[11px] text-white/55">{entry.authorHint}</span>
          ) : null}
        </span>
      </Link>
    </div>
  );
}

function ReelAction({
  label,
  count,
  icon: Icon,
  pressed,
  pending,
  onClick,
}: {
  label: string;
  count: number;
  icon: typeof Heart;
  pressed?: boolean;
  pending?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      disabled={pending}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 text-sm text-white/90",
        pressed && "text-rose-400",
      )}
    >
      {pending ? (
        <Loader2 className="size-5 animate-spin" />
      ) : (
        <Icon className={cn("size-5", pressed && "fill-current")} strokeWidth={1.7} />
      )}
      <span className="sr-only">{label}</span>
      <span className="tabular-nums">{count}</span>
    </button>
  );
}

function CommentSheet({
  post,
  authorName,
  viewerId,
  isOwner,
  following,
  onChange,
  onClose,
}: {
  post: ClubPostView;
  authorName: string;
  viewerId: string;
  isOwner: boolean;
  following: boolean;
  onChange: (post: ClubPostView) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canComment = !isOwner && following;

  async function publishComment() {
    setPending("comment");
    setError(null);
    const result = await commentOnClubPost(post.id, draft, null);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({ ...post, comments: [...post.comments, result.comment] });
    setDraft("");
  }

  async function publishReply(parentId: string) {
    setPending(`reply:${parentId}`);
    setError(null);
    const result = await commentOnClubPost(post.id, replyDraft, parentId);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({
      ...post,
      comments: post.comments.map((comment) =>
        comment.id === parentId
          ? { ...comment, replies: [...comment.replies, result.comment] }
          : comment,
      ),
    });
    setReplyDraft("");
    setReplyTo(null);
  }

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-black/45">
      <button type="button" aria-label="Fechar comentários" className="min-h-0 flex-1" onClick={onClose} />
      <section
        role="dialog"
        aria-label={`Comentários da postagem de ${authorName}`}
        className="flex max-h-[72dvh] flex-col rounded-t-[28px] bg-neutral-950 text-white shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-3">
          <h2 className="text-sm font-medium">Comentários</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar comentários"
            className="inline-flex size-10 items-center justify-center rounded-full text-white/70"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 [touch-action:pan-y]">
          {post.comments.length === 0 ? (
            <p className="py-6 text-sm text-white/50">Nenhum comentário ainda.</p>
          ) : (
            <ul className="flex flex-col gap-4 pb-4">
              {post.comments.map((comment) => (
                <li key={comment.id}>
                  <CommentLine comment={comment} viewerId={viewerId} />
                  {canComment ? (
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(comment.id);
                        setReplyDraft("");
                      }}
                      className="mt-1 text-xs text-white/45"
                    >
                      Responder
                    </button>
                  ) : null}
                  {replyTo === comment.id ? (
                    <CommentField
                      value={replyDraft}
                      placeholder={`Responder a ${comment.authorName}`}
                      pending={pending === `reply:${comment.id}`}
                      onChange={setReplyDraft}
                      onSubmit={() => void publishReply(comment.id)}
                    />
                  ) : null}
                  {comment.replies.length > 0 ? (
                    <ul className="mt-2 ml-4 flex flex-col gap-3 border-l border-white/10 pl-3">
                      {comment.replies.map((reply) => (
                        <li key={reply.id}>
                          <CommentLine comment={reply} viewerId={viewerId} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-white/10 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {error ? <p className="mb-2 text-sm text-red-300">{error}</p> : null}
          {canComment ? (
            <CommentField
              value={draft}
              placeholder="Comente esta postagem"
              pending={pending === "comment"}
              onChange={setDraft}
              onSubmit={() => void publishComment()}
            />
          ) : isOwner ? null : (
            <p className="text-sm text-white/55">Siga o clube para comentar.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function CommentLine({
  comment,
  viewerId,
}: {
  comment: Pick<ClubCommentView, "userId" | "authorName" | "body" | "createdAt" | "isAuthor">;
  viewerId: string;
}) {
  return (
    <p className="text-sm leading-5">
      <span className="font-medium text-white">
        {comment.authorName}
        {comment.userId === viewerId ? " · você" : ""}
        {comment.isAuthor ? " · autor" : ""}
      </span>{" "}
      <span className="whitespace-pre-wrap text-white/85">{comment.body}</span>
      <span className="mt-0.5 block text-[11px] text-white/40">{formatClubTime(comment.createdAt)}</span>
    </p>
  );
}

function CommentField({
  value,
  placeholder,
  pending,
  onChange,
  onSubmit,
}: {
  value: string;
  placeholder: string;
  pending: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <form
      className="mt-2 flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={2}
        maxLength={CLUB_COMMENT_MAX}
        className="min-w-0 flex-1 resize-none rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white outline-none placeholder:text-white/35"
      />
      <button
        type="submit"
        disabled={pending || value.trim().length < 1}
        aria-label="Publicar comentário"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-black disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
      </button>
    </form>
  );
}

function countComments(post: ClubPostView) {
  return post.comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0);
}

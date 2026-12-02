"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, Heart, Loader2, MessageCircle, Share, X } from "lucide-react";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { REVIEW_COMMENT_MAX } from "@/lib/review-clubs/limits";
import { reviewClubHref, reviewHref } from "@/lib/review-clubs/paths";
import { formatReviewDate, reviewExcerpt } from "@/lib/review-clubs/text";
import type { DiscoveryReview, ReviewFeedComment, ReviewFeedReview } from "@/lib/review-clubs/types";
import { dashboardScroller } from "@/lib/navigation/place";
import { shareUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { createReviewComment, toggleReviewLove } from "@/src/actions/review-clubs";

export function ReviewReel({
  entries,
  initialId,
  onChange,
  onClose,
  onOpenClub,
}: {
  entries: DiscoveryReview[];
  initialId: string;
  onChange: (review: ReviewFeedReview) => void;
  onClose: () => void;
  onOpenClub?: () => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [commentId, setCommentId] = useState<string | null>(null);
  const commentEntry = entries.find((entry) => entry.review.id === commentId) ?? null;

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = scroller.querySelector<HTMLElement>(`[data-reel="${CSS.escape(initialId)}"]`);
    if (target) scroller.scrollTop = target.offsetTop;
    // Abre na resenha escolhida e não reposiciona enquanto a pessoa desliza.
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
      if (commentId) {
        setCommentId(null);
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
  }, [commentId, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] h-dvh bg-black text-white">
      <button
        type="button"
        onClick={onClose}
        aria-label="Voltar para o Clube de Resenhas"
        className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 z-10 inline-flex size-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md"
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
            key={entry.review.id}
            entry={entry}
            onChange={onChange}
            onOpenClub={onOpenClub}
            onOpenComments={() => setCommentId(entry.review.id)}
          />
        ))}
      </div>
      {commentEntry ? (
        <CommentSheet
          entry={commentEntry}
          onChange={onChange}
          onClose={() => setCommentId(null)}
        />
      ) : null}
    </div>,
    document.body,
  );
}

function ReelSlide({
  entry,
  onChange,
  onOpenClub,
  onOpenComments,
}: {
  entry: DiscoveryReview;
  onChange: (review: ReviewFeedReview) => void;
  onOpenClub?: () => void;
  onOpenComments: () => void;
}) {
  const { review } = entry;
  const [pending, setPending] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function love() {
    setPending("love");
    setError(null);
    const result = await toggleReviewLove(review.id);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({ ...review, lovedByViewer: result.loved, loveCount: result.loveCount });
  }

  async function share() {
    const url = shareUrl(reviewHref(entry.clubSlug, review.id));
    const payload = {
      title: review.title,
      text: reviewExcerpt(review.content, 140),
      url,
    };
    setError(null);
    setPending("share");
    try {
      if (navigator.share) await navigator.share(payload);
      else {
        await navigator.clipboard.writeText(`${review.title}\n${url}`);
        setCopied(true);
      }
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        setPending(null);
        return;
      }
      try {
        await navigator.clipboard.writeText(`${review.title}\n${url}`);
        setCopied(true);
      } catch {
        setPending(null);
        setError("Não foi possível compartilhar.");
        return;
      }
    }
    setPending(null);
  }

  return (
    <article data-reel={review.id} className="flex h-dvh shrink-0 snap-start flex-col">
      <ReelHeader entry={entry} onOpenClub={onOpenClub} />
      {review.coverImage ? (
        <div className="flex min-h-0 flex-1 items-center justify-center px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={review.coverImage}
            alt=""
            draggable={false}
            className="pointer-events-none max-h-full max-w-full object-contain select-none"
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 [touch-action:pan-y]">
          <div className="m-auto w-full max-w-lg py-6">
            <p className="text-xs text-white/55">{formatReviewDate(review.createdAt)}</p>
            <h2 className="mt-2 text-2xl font-medium text-white">{review.title}</h2>
            <p className="mt-4 text-justify text-[17px] leading-7 whitespace-pre-wrap text-white/95">
              {review.content}
            </p>
          </div>
        </div>
      )}
      <div className={cn("shrink-0", review.coverImage ? "px-5 pt-4" : "px-6")}>
        {review.coverImage ? (
          <div className="max-h-[30dvh] overflow-y-auto">
            <p className="text-xs text-white/55">{formatReviewDate(review.createdAt)}</p>
            <h2 className="mt-2 text-lg font-medium text-white">{review.title}</h2>
            <p className="mt-2 text-[15px] leading-6 whitespace-pre-wrap text-white/90">
              {review.content}
            </p>
          </div>
        ) : null}
        {error ? <p className="mt-2 text-sm text-red-300">{error}</p> : null}
        <div className="flex items-center gap-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-white">
          <ReelAction
            label={review.lovedByViewer ? "Desfazer amei" : "Amei"}
            count={review.loveCount}
            pressed={review.lovedByViewer}
            pending={pending === "love"}
            icon={Heart}
            onClick={() => void love()}
          />
          <ReelAction
            label="Comentar"
            count={countComments(review)}
            icon={MessageCircle}
            onClick={onOpenComments}
          />
          <ReelAction
            label={copied ? "Link copiado" : "Compartilhar"}
            icon={Share}
            pending={pending === "share"}
            onClick={() => void share()}
          />
        </div>
      </div>
    </article>
  );
}

function ReelHeader({
  entry,
  onOpenClub,
}: {
  entry: DiscoveryReview;
  onOpenClub?: () => void;
}) {
  const initial = entry.authorName.slice(0, 1).toUpperCase() || "L";
  return (
    <div className="flex shrink-0 items-center gap-2 pr-4 pl-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <span className="size-11 shrink-0" aria-hidden />
      <Link
        href={reviewClubHref(entry.clubSlug)}
        onClick={onOpenClub}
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
            {entry.isAuthor ? <AuthorMark userId={entry.authorId} tone="inverse" /> : null}
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-white/55">{entry.clubName}</span>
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
  count?: number;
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
      aria-label={label}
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
      {count !== undefined ? <span className="tabular-nums">{count}</span> : null}
    </button>
  );
}

function CommentSheet({
  entry,
  onChange,
  onClose,
}: {
  entry: DiscoveryReview;
  onChange: (review: ReviewFeedReview) => void;
  onClose: () => void;
}) {
  const { review } = entry;
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canComment = entry.following;

  async function publish(content: string, parentId: string | null) {
    setPending(parentId ? `reply:${parentId}` : "comment");
    setError(null);
    const result = await createReviewComment(review.id, content, parentId);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const next = result.comment;
    if (parentId) {
      onChange({
        ...review,
        comments: review.comments.map((comment) =>
          comment.id === parentId
            ? { ...comment, replies: [...comment.replies, next] }
            : comment,
        ),
      });
      setReplyDraft("");
      setReplyTo(null);
      return;
    }
    onChange({
      ...review,
      comments: [...review.comments, { ...next, replies: [] }],
    });
    setDraft("");
  }

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-black/45">
      <button type="button" aria-label="Fechar comentários" className="min-h-0 flex-1" onClick={onClose} />
      <section
        role="dialog"
        aria-label={`Comentários de ${review.title}`}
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
          {review.comments.length === 0 ? (
            <p className="py-6 text-sm text-white/50">Nenhum comentário ainda.</p>
          ) : (
            <ul className="flex flex-col gap-4 pb-4">
              {review.comments.map((comment) => (
                <li key={comment.id}>
                  <CommentLine comment={comment} />
                  {entry.owned ? (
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
                      onSubmit={() => void publish(replyDraft, comment.id)}
                    />
                  ) : null}
                  {comment.replies.length > 0 ? (
                    <ul className="mt-2 ml-4 flex flex-col gap-3 border-l border-white/10 pl-3">
                      {comment.replies.map((reply) => (
                        <li key={reply.id}>
                          <CommentLine comment={reply} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-white/10 px-5 py-3">
          {error ? <p className="mb-2 text-sm text-red-300">{error}</p> : null}
          {canComment ? (
            <CommentField
              value={draft}
              placeholder="Escreva um comentário"
              pending={pending === "comment"}
              onChange={setDraft}
              onSubmit={() => void publish(draft, null)}
            />
          ) : (
            <p className="py-2 text-sm text-white/50">Siga o clube para comentar.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function CommentLine({ comment }: { comment: ReviewFeedComment | ReviewFeedComment["replies"][number] }) {
  return (
    <p className="text-sm leading-relaxed text-white/90">
      <span className="font-medium text-white">{comment.authorName}</span>{" "}
      <span className="whitespace-pre-wrap">{comment.content}</span>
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
        maxLength={REVIEW_COMMENT_MAX}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={2}
        className="min-w-0 flex-1 resize-y rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/35"
      />
      <button
        type="submit"
        disabled={pending || value.trim().length < 1}
        aria-label="Publicar comentário"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-black disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
      </button>
    </form>
  );
}

function countComments(review: ReviewFeedReview) {
  return review.comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0);
}

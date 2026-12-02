"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { ProfileLink } from "@/components/dashboard/profile-link";
import { ReviewShareButton } from "@/components/review-clubs/share-button";
import { isReviewClubFollower } from "@/lib/review-clubs/access";
import { REVIEW_COMMENT_MAX } from "@/lib/review-clubs/limits";
import { editReviewHref, reviewHref } from "@/lib/review-clubs/paths";
import { formatReviewDate, lovesLabel, reviewExcerpt, wasReviewEdited } from "@/lib/review-clubs/text";
import type {
  ReviewClubDetail,
  ReviewCommentView,
  ReviewDetail,
} from "@/lib/review-clubs/types";
import { cn } from "@/lib/utils";
import {
  createReviewComment,
  deleteReviewComment,
  toggleCommentLove,
  toggleReviewLove,
  updateReviewComment,
} from "@/src/actions/review-clubs";

export function ReviewDiscussion({
  viewerId,
  club,
  review,
  comments,
  commentPage,
  hasMoreComments,
}: {
  viewerId: string;
  club: ReviewClubDetail;
  review: ReviewDetail;
  comments: ReviewCommentView[];
  commentPage: number;
  hasMoreComments: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [loves, setLoves] = useState<{ loved: boolean; count: number } | null>(null);
  const [commentLoves, setCommentLoves] = useState<Record<string, { loved: boolean; count: number }>>(
    {},
  );

  const following = isReviewClubFollower(club.viewerRole);
  const ownsReview = review.author.id === viewerId;
  const reviewLove = loves ?? { loved: review.lovedByViewer, count: review.loveCount };

  function loveOf(comment: ReviewCommentView) {
    return commentLoves[comment.id] ?? { loved: comment.lovedByViewer, count: comment.loveCount };
  }

  function run(
    key: string,
    action: Promise<{ ok: true } | { ok: false; error: string }>,
    after?: () => void,
  ) {
    setPending(key);
    setError(null);
    void action.then((result) => {
      setPending(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      after?.();
      router.refresh();
    });
  }

  function loveReview() {
    const optimistic = {
      loved: !reviewLove.loved,
      count: Math.max(0, reviewLove.count + (reviewLove.loved ? -1 : 1)),
    };
    setLoves(optimistic);
    setPending("review-love");
    setError(null);
    void toggleReviewLove(review.id).then((result) => {
      setPending(null);
      if (!result.ok) {
        setLoves(null);
        setError(result.error);
        return;
      }
      setLoves({ loved: result.loved, count: result.loveCount });
      router.refresh();
    });
  }

  function loveComment(comment: ReviewCommentView) {
    const current = loveOf(comment);
    const optimistic = {
      loved: !current.loved,
      count: Math.max(0, current.count + (current.loved ? -1 : 1)),
    };
    setCommentLoves((map) => ({ ...map, [comment.id]: optimistic }));
    setPending(`love:${comment.id}`);
    setError(null);
    void toggleCommentLove(comment.id).then((result) => {
      setPending(null);
      if (!result.ok) {
        setCommentLoves((map) => {
          const next = { ...map };
          delete next[comment.id];
          return next;
        });
        setError(result.error);
        return;
      }
      setCommentLoves((map) => ({
        ...map,
        [comment.id]: { loved: result.loved, count: result.loveCount },
      }));
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <article className="overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5">
        {review.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={review.coverImage}
            alt=""
            className="max-h-80 w-full bg-[#f6f1e6] object-contain"
          />
        ) : null}
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h1 className="min-w-0 text-2xl font-medium tracking-tight break-words text-ink sm:text-3xl">
              {review.title}
            </h1>
            <ReviewShareButton
              slug={club.slug}
              reviewId={review.id}
              title={review.title}
              excerpt={reviewExcerpt(review.content)}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
            <ProfileLink
              userId={review.author.id}
              name={review.author.name}
              image={review.author.image}
              author={review.author.author}
            />
            <span className="text-xs text-ink/45">{formatReviewDate(review.createdAt)}</span>
            {wasReviewEdited(review.createdAt, review.updatedAt) ? (
              <span className="text-xs text-ink/40">editada</span>
            ) : null}
          </div>
          <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-ink/80">
            {review.content}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={pending !== null || !following}
              onClick={loveReview}
              aria-pressed={reviewLove.loved}
              aria-label={
                reviewLove.loved
                  ? `Desfazer amei, ${lovesLabel(reviewLove.count)}`
                  : `Amei, ${lovesLabel(reviewLove.count)}`
              }
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-3 text-sm disabled:opacity-40",
                reviewLove.loved
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-ink/10 bg-white/80 text-ink",
              )}
            >
              <Heart
                className="size-4"
                strokeWidth={1.7}
                fill={reviewLove.loved ? "currentColor" : "none"}
              />
              Amei
              <span>{reviewLove.count}</span>
            </button>
            {ownsReview ? (
              <Link
                href={editReviewHref(club.slug, review.id)}
                className="text-sm text-ink/60 underline-offset-4 hover:underline"
              >
                Editar resenha
              </Link>
            ) : null}
          </div>
          {!following ? (
            <p className="mt-3 text-xs text-ink/50">Siga o clube para marcar amei e comentar.</p>
          ) : null}
        </div>
      </article>

      <section className="rounded-[28px] border border-white/60 bg-white/75 p-5 shadow-sm shadow-black/5 sm:p-6">
        <h2 className="text-lg font-medium text-ink">Comentários</h2>
        {following ? (
          <form
            className="mt-4"
            onSubmit={(event) => {
              event.preventDefault();
              run("comment", createReviewComment(review.id, draft), () => setDraft(""));
            }}
          >
            <label className="sr-only" htmlFor="review-comment">
              Comentário
            </label>
            <textarea
              id="review-comment"
              value={draft}
              maxLength={REVIEW_COMMENT_MAX}
              rows={4}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Escreva um comentário"
              className="w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
            />
            <button
              type="submit"
              disabled={pending !== null || draft.trim().length < 1}
              className="mt-3 inline-flex h-11 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-40"
            >
              {pending === "comment" ? <Loader2 className="size-4 animate-spin" /> : "Comentar"}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-ink/55">Siga o clube para comentar esta resenha.</p>
        )}

        {commentPage > 0 || hasMoreComments ? (
          <div className="mt-4 flex gap-3 text-sm">
            {commentPage > 0 ? (
              <Link
                href={
                  commentPage === 1
                    ? reviewHref(club.slug, review.id)
                    : `${reviewHref(club.slug, review.id)}?comentarios=${commentPage}`
                }
                className="text-ink/60 underline-offset-4 hover:underline"
              >
                Comentários mais recentes
              </Link>
            ) : null}
            {hasMoreComments ? (
              <Link
                href={`${reviewHref(club.slug, review.id)}?comentarios=${commentPage + 2}`}
                className="text-ink/60 underline-offset-4 hover:underline"
              >
                Comentários mais antigos
              </Link>
            ) : null}
          </div>
        ) : null}
        {comments.length === 0 ? (
          <p className="mt-5 text-sm text-ink/55">Nenhum comentário ainda.</p>
        ) : (
          <ul className="mt-5 space-y-4">
            {comments.map((comment) => (
              <li key={comment.id}>
                <CommentCard
                  comment={comment}
                  viewerId={viewerId}
                  ownsReview={ownsReview}
                  following={following}
                  pending={pending}
                  editing={editing}
                  editDraft={editDraft}
                  confirmDelete={confirmDelete}
                  replyTo={replyTo}
                  replyDraft={replyDraft}
                  love={loveOf(comment)}
                  onLove={() => loveComment(comment)}
                  onEditStart={() => {
                    setEditing(comment.id);
                    setEditDraft(comment.content);
                    setConfirmDelete(null);
                  }}
                  onEditDraft={setEditDraft}
                  onEditCancel={() => setEditing(null)}
                  onEditSave={() =>
                    run(`edit:${comment.id}`, updateReviewComment(comment.id, editDraft), () =>
                      setEditing(null),
                    )
                  }
                  onDeleteAsk={() => setConfirmDelete(comment.id)}
                  onDeleteCancel={() => setConfirmDelete(null)}
                  onDelete={() =>
                    run(`delete:${comment.id}`, deleteReviewComment(comment.id), () =>
                      setConfirmDelete(null),
                    )
                  }
                  onReplyStart={() => {
                    setReplyTo(comment.id);
                    setReplyDraft("");
                  }}
                  onReplyDraft={setReplyDraft}
                  onReplyCancel={() => setReplyTo(null)}
                  onReply={() =>
                    run(
                      `reply:${comment.id}`,
                      createReviewComment(review.id, replyDraft, comment.id),
                      () => {
                        setReplyTo(null);
                        setReplyDraft("");
                      },
                    )
                  }
                  childLove={loveOf}
                  onChildLove={loveComment}
                  onChildEditStart={(child) => {
                    setEditing(child.id);
                    setEditDraft(child.content);
                    setConfirmDelete(null);
                  }}
                  onChildDeleteAsk={(child) => setConfirmDelete(child.id)}
                  onChildDelete={(child) =>
                    run(`delete:${child.id}`, deleteReviewComment(child.id), () =>
                      setConfirmDelete(null),
                    )
                  }
                  onChildEditSave={(child) =>
                    run(`edit:${child.id}`, updateReviewComment(child.id, editDraft), () =>
                      setEditing(null),
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
        {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
      </section>
    </div>
  );
}

function CommentCard({
  comment,
  viewerId,
  ownsReview,
  following,
  pending,
  editing,
  editDraft,
  confirmDelete,
  replyTo,
  replyDraft,
  love,
  onLove,
  onEditStart,
  onEditDraft,
  onEditCancel,
  onEditSave,
  onDeleteAsk,
  onDeleteCancel,
  onDelete,
  onReplyStart,
  onReplyDraft,
  onReplyCancel,
  onReply,
  childLove,
  onChildLove,
  onChildEditStart,
  onChildDeleteAsk,
  onChildDelete,
  onChildEditSave,
}: {
  comment: ReviewCommentView;
  viewerId: string;
  ownsReview: boolean;
  following: boolean;
  pending: string | null;
  editing: string | null;
  editDraft: string;
  confirmDelete: string | null;
  replyTo: string | null;
  replyDraft: string;
  love: { loved: boolean; count: number };
  onLove: () => void;
  onEditStart: () => void;
  onEditDraft: (value: string) => void;
  onEditCancel: () => void;
  onEditSave: () => void;
  onDeleteAsk: () => void;
  onDeleteCancel: () => void;
  onDelete: () => void;
  onReplyStart: () => void;
  onReplyDraft: (value: string) => void;
  onReplyCancel: () => void;
  onReply: () => void;
  childLove: (comment: ReviewCommentView) => { loved: boolean; count: number };
  onChildLove: (comment: ReviewCommentView) => void;
  onChildEditStart: (comment: ReviewCommentView) => void;
  onChildDeleteAsk: (comment: ReviewCommentView) => void;
  onChildDelete: (comment: ReviewCommentView) => void;
  onChildEditSave: (comment: ReviewCommentView) => void;
}) {
  const own = comment.author.id === viewerId;

  return (
    <article className="rounded-3xl border border-ink/10 bg-white/70 p-4">
      <CommentBody
        comment={comment}
        own={own}
        canDelete={own || ownsReview}
        following={following}
        pending={pending}
        editing={editing === comment.id}
        editDraft={editDraft}
        confirmDelete={confirmDelete === comment.id}
        love={love}
        onLove={onLove}
        onEditStart={onEditStart}
        onEditDraft={onEditDraft}
        onEditCancel={onEditCancel}
        onEditSave={onEditSave}
        onDeleteAsk={onDeleteAsk}
        onDeleteCancel={onDeleteCancel}
        onDelete={onDelete}
      />
      {ownsReview ? (
        replyTo === comment.id ? (
          <form
            className="mt-3"
            onSubmit={(event) => {
              event.preventDefault();
              onReply();
            }}
          >
            <label className="sr-only" htmlFor={`reply-${comment.id}`}>
              Resposta
            </label>
            <textarea
              id={`reply-${comment.id}`}
              value={replyDraft}
              maxLength={REVIEW_COMMENT_MAX}
              rows={3}
              onChange={(event) => onReplyDraft(event.target.value)}
              placeholder="Responder este comentário"
              className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-sm text-ink outline-none"
            />
            <div className="mt-2 flex gap-2">
              <button
                type="submit"
                disabled={pending !== null || replyDraft.trim().length < 1}
                className="inline-flex h-10 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-40"
              >
                Responder
              </button>
              <button type="button" onClick={onReplyCancel} className="px-3 text-sm text-ink/60">
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={onReplyStart} className="mt-3 text-sm text-ink/60">
            Responder
          </button>
        )
      ) : null}
      {comment.replies.length > 0 ? (
        <ul className="mt-3 space-y-3 border-l border-ink/10 pl-4">
          {comment.replies.map((reply) => (
            <li key={reply.id}>
              <CommentBody
                comment={reply}
                own={reply.author.id === viewerId}
                canDelete={reply.author.id === viewerId || ownsReview}
                following={following}
                pending={pending}
                editing={editing === reply.id}
                editDraft={editDraft}
                confirmDelete={confirmDelete === reply.id}
                love={childLove(reply)}
                onLove={() => onChildLove(reply)}
                onEditStart={() => onChildEditStart(reply)}
                onEditDraft={onEditDraft}
                onEditCancel={onEditCancel}
                onEditSave={() => onChildEditSave(reply)}
                onDeleteAsk={() => onChildDeleteAsk(reply)}
                onDeleteCancel={onDeleteCancel}
                onDelete={() => onChildDelete(reply)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

function CommentBody({
  comment,
  own,
  canDelete,
  following,
  pending,
  editing,
  editDraft,
  confirmDelete,
  love,
  onLove,
  onEditStart,
  onEditDraft,
  onEditCancel,
  onEditSave,
  onDeleteAsk,
  onDeleteCancel,
  onDelete,
}: {
  comment: ReviewCommentView;
  own: boolean;
  canDelete: boolean;
  following: boolean;
  pending: string | null;
  editing: boolean;
  editDraft: string;
  confirmDelete: boolean;
  love: { loved: boolean; count: number };
  onLove: () => void;
  onEditStart: () => void;
  onEditDraft: (value: string) => void;
  onEditCancel: () => void;
  onEditSave: () => void;
  onDeleteAsk: () => void;
  onDeleteCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <ProfileLink
          userId={comment.author.id}
          name={comment.author.name}
          image={comment.author.image}
          author={comment.author.author}
        />
        <span className="text-xs text-ink/45">{formatReviewDate(comment.createdAt)}</span>
        {wasReviewEdited(comment.createdAt, comment.updatedAt) ? (
          <span className="text-xs text-ink/40">editado</span>
        ) : null}
      </div>
      {editing ? (
        <textarea
          value={editDraft}
          maxLength={REVIEW_COMMENT_MAX}
          rows={4}
          onChange={(event) => onEditDraft(event.target.value)}
          className="mt-3 w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-sm text-ink outline-none"
        />
      ) : (
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink/80">
          {comment.content}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending !== null || !following}
          onClick={onLove}
          aria-pressed={love.loved}
          aria-label={love.loved ? `Desfazer amei, ${lovesLabel(love.count)}` : `Amei, ${lovesLabel(love.count)}`}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs disabled:opacity-40",
            love.loved ? "border-red-200 bg-red-50 text-red-700" : "border-ink/10 bg-white text-ink",
          )}
        >
          <Heart className="size-3.5" strokeWidth={1.7} fill={love.loved ? "currentColor" : "none"} />
          Amei
          <span>{love.count}</span>
        </button>
        {editing ? (
          <>
            <button
              type="button"
              disabled={pending !== null || editDraft.trim().length < 1}
              onClick={onEditSave}
              className="text-xs font-medium text-ink disabled:opacity-40"
            >
              Salvar
            </button>
            <button type="button" onClick={onEditCancel} className="text-xs text-ink/55">
              Cancelar
            </button>
          </>
        ) : (
          <>
            {own ? (
              <button type="button" onClick={onEditStart} className="text-xs text-ink/55">
                Editar
              </button>
            ) : null}
            {canDelete ? (
              confirmDelete ? (
                <>
                  <button type="button" onClick={onDelete} className="text-xs text-red-700">
                    Confirmar
                  </button>
                  <button type="button" onClick={onDeleteCancel} className="text-xs text-ink/55">
                    Cancelar
                  </button>
                </>
              ) : (
                <button type="button" onClick={onDeleteAsk} className="text-xs text-ink/55">
                  Apagar
                </button>
              )
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

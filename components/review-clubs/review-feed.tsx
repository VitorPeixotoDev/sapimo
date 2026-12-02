"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Loader2, MessageCircle, Share } from "lucide-react";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { ReviewReel } from "@/components/review-clubs/review-reel";
import { reviewClubHref, reviewHref } from "@/lib/review-clubs/paths";
import { formatReviewDate, reviewExcerpt } from "@/lib/review-clubs/text";
import type { DiscoveryReview, ReviewFeedReview } from "@/lib/review-clubs/types";
import { shareUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
  followReviewClub,
  loadMoreDiscoveryReviews,
  loadMoreFollowedReviews,
  toggleReviewLove,
  unfollowReviewClub,
} from "@/src/actions/review-clubs";

export function ReviewDiscoveryFeed({
  reviews,
  hasMore,
  scope,
  empty,
  active = true,
  onOpenClub,
}: {
  reviews: DiscoveryReview[];
  hasMore: boolean;
  scope: "following" | "discovery";
  empty: string;
  active?: boolean;
  onOpenClub?: () => void;
}) {
  const [items, setItems] = useState(reviews);
  const [more, setMore] = useState(hasMore);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [trackedActive, setTrackedActive] = useState(active);

  if (trackedActive !== active) {
    setTrackedActive(active);
    if (!active) setOpenId(null);
  } else if (openId && !items.some((item) => item.review.id === openId)) {
    setOpenId(null);
  }

  function updateReview(next: ReviewFeedReview) {
    setItems((current) =>
      current.map((entry) => (entry.review.id === next.id ? { ...entry, review: next } : entry)),
    );
  }

  async function loadMore() {
    const oldest = items.at(-1);
    if (!oldest) return;
    setPending(true);
    setError(null);
    const result =
      scope === "following"
        ? await loadMoreFollowedReviews(oldest.review.createdAt)
        : await loadMoreDiscoveryReviews(oldest.review.createdAt);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setItems((current) => {
      const ids = new Set(current.map((item) => item.review.id));
      return [...current, ...result.reviews.filter((item) => !ids.has(item.review.id))];
    });
    setMore(result.hasMore);
  }

  if (items.length === 0) {
    return (
      <p className="mx-4 mt-4 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65 shadow-sm shadow-black/5 backdrop-blur-md md:mx-0">
        {empty}
      </p>
    );
  }

  return (
    <div>
      <div className="md:flex md:flex-col md:gap-8">
        {items.map((item) => (
          <ReviewCard
            key={item.review.id}
            item={item}
            onOpen={() => setOpenId(item.review.id)}
            onOpenClub={onOpenClub}
            onChange={updateReview}
            onFollowingChange={(clubId, following) =>
              setItems((current) =>
                current.map((entry) => (entry.clubId === clubId ? { ...entry, following } : entry)),
              )
            }
            onError={setError}
          />
        ))}
      </div>
      {error ? <p className="px-4 py-3 text-sm text-red-700 md:px-0">{error}</p> : null}
      {active && openId ? (
        <ReviewReel
          entries={items}
          initialId={openId}
          onChange={updateReview}
          onOpenClub={onOpenClub}
          onClose={() => setOpenId(null)}
        />
      ) : null}
      {more ? (
        <div className="px-4 py-4 md:px-0">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={pending}
            className="text-sm font-medium text-ink/60 hover:text-ink disabled:opacity-50"
          >
            {pending ? "Carregando…" : "Resenhas anteriores"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ReviewCard({
  item,
  onOpen,
  onOpenClub,
  onChange,
  onFollowingChange,
  onError,
}: {
  item: DiscoveryReview;
  onOpen: () => void;
  onOpenClub?: () => void;
  onChange: (review: ReviewFeedReview) => void;
  onFollowingChange: (clubId: string, following: boolean) => void;
  onError: (message: string) => void;
}) {
  return (
    <article id={`resenha-${item.review.id}`} className="scroll-mt-24">
      <div className="md:hidden">
        <CardBody layout="feed" item={item} onOpen={onOpen} onOpenClub={onOpenClub} onChange={onChange} onFollowingChange={onFollowingChange} onError={onError} />
      </div>
      <div className="hidden overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5 md:block">
        <CardBody layout="blog" item={item} onOpen={onOpen} onOpenClub={onOpenClub} onChange={onChange} onFollowingChange={onFollowingChange} onError={onError} />
      </div>
    </article>
  );
}

function CardBody({
  layout,
  item,
  onOpen,
  onOpenClub,
  onChange,
  onFollowingChange,
  onError,
}: {
  layout: "feed" | "blog";
  item: DiscoveryReview;
  onOpen: () => void;
  onOpenClub?: () => void;
  onChange: (review: ReviewFeedReview) => void;
  onFollowingChange: (clubId: string, following: boolean) => void;
  onError: (message: string) => void;
}) {
  const { review } = item;
  const feed = layout === "feed";
  const [pending, setPending] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const initial = item.authorName.slice(0, 1).toUpperCase() || "L";

  async function love() {
    setPending("love");
    const result = await toggleReviewLove(review.id);
    setPending(null);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onChange({ ...review, lovedByViewer: result.loved, loveCount: result.loveCount });
  }

  async function share() {
    const url = shareUrl(reviewHref(item.clubSlug, review.id));
    try {
      if (navigator.share) {
        await navigator.share({
          title: review.title,
          text: reviewExcerpt(review.content, 140),
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(`${review.title}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      onError("Não foi possível compartilhar.");
    }
  }

  const identity = (
    <Link
      href={reviewClubHref(item.clubSlug)}
      onClick={onOpenClub}
      className="flex min-w-0 flex-1 items-center gap-3"
    >
      {item.authorImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.authorImage}
          alt=""
          referrerPolicy="no-referrer"
          className="size-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/10 text-sm font-medium text-ink">
          {initial}
        </span>
      )}
      <span className="min-w-0">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium text-ink">{item.authorName}</span>
          {item.isAuthor ? <AuthorMark userId={item.authorId} /> : null}
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-ink/45">{item.clubName}</span>
      </span>
    </Link>
  );

  return (
    <div className={feed ? "flex gap-3 border-b border-ink/10 px-4 py-4" : "px-7 py-6 sm:px-8"}>
      {feed ? (
        <Link href={reviewClubHref(item.clubSlug)} onClick={onOpenClub} className="shrink-0">
          {item.authorImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.authorImage} alt="" referrerPolicy="no-referrer" className="size-10 rounded-full object-cover" />
          ) : (
            <span className="flex size-10 items-center justify-center rounded-full bg-ink/10 text-sm font-medium text-ink">
              {initial}
            </span>
          )}
        </Link>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          {feed ? (
            <Link href={reviewClubHref(item.clubSlug)} onClick={onOpenClub} className="min-w-0 flex-1">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-sm font-medium text-ink">{item.authorName}</span>
                {item.isAuthor ? <AuthorMark userId={item.authorId} /> : null}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-ink/45">{item.clubName}</span>
            </Link>
          ) : (
            identity
          )}
          {item.owned ? null : (
            <FollowClubButton
              slug={item.clubSlug}
              name={item.clubName}
              following={item.following}
              onChange={(following) => onFollowingChange(item.clubId, following)}
              onError={onError}
            />
          )}
          <span className="shrink-0 text-[11px] text-ink/40">{formatReviewDate(review.createdAt)}</span>
        </div>
        <button type="button" onClick={onOpen} className="mt-3 block w-full text-left">
          <h2 className={cn("font-medium text-ink", feed ? "text-[15px]" : "text-xl")}>{review.title}</h2>
          <p className={cn("mt-1 line-clamp-4 whitespace-pre-wrap text-ink/80", feed ? "text-[15px] leading-6" : "mt-3 text-sm leading-relaxed")}>
            {review.content}
          </p>
        </button>
        {review.coverImage ? (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Ver a capa de ${review.title} por inteiro`}
            className="mt-3 block w-full cursor-zoom-in"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={review.coverImage}
              alt=""
              className="max-h-80 w-full rounded-2xl bg-[#f6f1e6] object-contain"
            />
          </button>
        ) : null}
        <div className={cn("flex items-center gap-5 text-ink/55", feed ? "mt-3" : "mt-6 border-t border-ink/10 pt-4")}>
          <button
            type="button"
            onClick={() => void love()}
            disabled={pending !== null}
            aria-pressed={review.lovedByViewer}
            aria-label={review.lovedByViewer ? "Desfazer amei" : "Amei"}
            className={cn("inline-flex items-center gap-1.5 text-sm", review.lovedByViewer && "text-rose-700")}
          >
            {pending === "love" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Heart className={cn("size-4", review.lovedByViewer && "fill-current")} strokeWidth={1.7} />
            )}
            <span className="tabular-nums">{review.loveCount}</span>
          </button>
          <button type="button" onClick={onOpen} aria-label="Comentar" className="inline-flex items-center gap-1.5 text-sm">
            <MessageCircle className="size-4" strokeWidth={1.7} />
            <span className="tabular-nums">
              {review.comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void share()}
            aria-label={copied ? "Link copiado" : "Compartilhar"}
            className="inline-flex items-center gap-1.5 text-sm"
          >
            <Share className="size-4" strokeWidth={1.7} />
          </button>
        </div>
      </div>
    </div>
  );
}

function FollowClubButton({
  slug,
  name,
  following,
  onChange,
  onError,
}: {
  slug: string;
  name: string;
  following: boolean;
  onChange: (following: boolean) => void;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    const next = !following;
    onChange(next);
    setPending(true);
    const result = next ? await followReviewClub(slug) : await unfollowReviewClub(slug);
    setPending(false);
    if (!result.ok) {
      onChange(!next);
      onError(result.error);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={pending}
      aria-pressed={following}
      aria-label={following ? `Deixar de seguir ${name}` : `Seguir ${name}`}
      className={cn(
        "shrink-0 rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50",
        following ? "border border-ink/15 text-ink/60" : "bg-ink text-paper",
      )}
    >
      {following ? "Seguindo" : "Seguir"}
    </button>
  );
}

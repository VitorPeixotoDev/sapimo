import Link from "next/link";
import { Heart, MessageSquare, Plus } from "lucide-react";
import { BackToTop } from "@/components/communities/back-to-top";
import { ReviewClubFollowButton } from "@/components/review-clubs/follow-button";
import { isReviewClubOwner } from "@/lib/review-clubs/access";
import { editReviewClubHref, newReviewHref, reviewClubHref, reviewHref } from "@/lib/review-clubs/paths";
import {
  commentsLabel,
  followersLabel,
  formatReviewDate,
  lovesLabel,
} from "@/lib/review-clubs/text";
import type { ReviewClubDetail, ReviewListItem } from "@/lib/review-clubs/types";

export function ReviewClubScreen({
  club,
  reviews,
  page,
  hasMoreReviews,
}: {
  club: ReviewClubDetail;
  reviews: ReviewListItem[];
  page: number;
  hasMoreReviews: boolean;
}) {
  const owner = isReviewClubOwner(club.viewerRole);
  const initial = club.name.slice(0, 1).toUpperCase() || "R";

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl overflow-x-clip px-4 pb-10 md:px-0">
      <header className="overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5">
        <div className="relative z-0 h-40 bg-[linear-gradient(135deg,#e4dfd4_0%,#f7f4ee_55%,#d7cfc3_100%)] sm:h-52">
          {club.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={club.coverImage} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <div className="px-4 pb-5 sm:px-6">
          <div className="relative z-10 -mt-8 flex items-end justify-between gap-3 sm:-mt-10">
            {club.avatarImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={club.avatarImage}
                alt=""
                className="size-16 shrink-0 rounded-full border-[3px] border-white bg-white object-cover shadow-sm sm:size-20"
              />
            ) : (
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full border-[3px] border-white bg-[#f3efe6] text-2xl font-medium text-ink shadow-sm sm:size-20">
                {initial}
              </span>
            )}
            <ReviewClubFollowButton slug={club.slug} role={club.viewerRole} />
          </div>
          <p className="mt-4 text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Clube de resenhas
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-tight break-words text-ink">
            {club.name}
          </h1>
          {owner ? (
            <p className="mt-3 text-sm leading-relaxed text-ink/60">Você criou este clube.</p>
          ) : null}
          {owner ? (
            <Link
              href={editReviewClubHref(club.slug)}
              className="mt-3 inline-flex text-sm text-ink/60 underline-offset-4 hover:underline"
            >
              Editar
            </Link>
          ) : null}
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/70">
            {club.description || "Este clube ainda não tem uma descrição."}
          </p>
          <p className="mt-3 text-xs text-ink/45">{followersLabel(club.followerCount)}</p>
        </div>
      </header>

      <section className="mt-6 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium text-ink">Resenhas</h2>
          {owner ? (
            <Link
              href={newReviewHref(club.slug)}
              className="inline-flex h-11 items-center gap-2 rounded-2xl bg-ink px-4 text-sm font-medium text-paper"
            >
              <Plus className="size-4" strokeWidth={1.8} />
              Nova resenha
            </Link>
          ) : (
            <p className="text-sm text-ink/55">Quem criou o clube publica as resenhas.</p>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="mt-4 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65">
            Nenhuma resenha por aqui. A primeira pode ser tão longa quanto o leitor quiser, até 5000 caracteres.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4">
            {reviews.map((review) => (
              <li key={review.id}>
                <Link
                  href={reviewHref(club.slug, review.id)}
                  className="flex min-w-0 gap-4 overflow-hidden rounded-[28px] border border-white/60 bg-white/75 p-4 shadow-sm shadow-black/5 transition hover:bg-white"
                >
                  {review.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={review.coverImage}
                      alt=""
                      className="max-h-56 w-36 shrink-0 rounded-2xl bg-[#f6f1e6] object-contain"
                    />
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-base font-medium text-ink">
                      {review.title}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-ink/65">
                      {review.excerpt}
                    </span>
                    <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/50">
                      <span>{review.author.name}</span>
                      <span>{formatReviewDate(review.createdAt)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="size-3.5" strokeWidth={1.7} />
                        {lovesLabel(review.loveCount)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="size-3.5" strokeWidth={1.7} />
                        {commentsLabel(review.commentCount)}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {page > 0 || hasMoreReviews ? (
          <div className="mt-4 flex gap-3 text-sm">
            {page > 0 ? (
              <Link
                href={page === 1 ? reviewClubHref(club.slug) : `${reviewClubHref(club.slug)}?pagina=${page}`}
                className="text-ink/60 underline-offset-4 hover:underline"
              >
                Resenhas mais recentes
              </Link>
            ) : null}
            {hasMoreReviews ? (
              <Link
                href={`${reviewClubHref(club.slug)}?pagina=${page + 2}`}
                className="text-ink/60 underline-offset-4 hover:underline"
              >
                Resenhas mais antigas
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>
      <BackToTop />
    </div>
  );
}

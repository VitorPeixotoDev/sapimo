import { cache } from "react";
import { and, asc, count, desc, eq, notExists, sql, type AnyColumn } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { auth } from "@/auth";
import { avatarSrc } from "@/lib/avatar/constants";
import { isUserId } from "@/lib/club/limits";
import {
  normalizeAuthorPanelSections,
  type AuthorPanelSectionState,
} from "@/lib/dashboard/author-panel-sections";
import { tastingFormLabel } from "@/lib/tasting/categorize";
import {
  isTastingCirculationStatus,
  type TastingCirculationStatus,
} from "@/lib/tasting/circulation";
import { isTastingRatingScore, type TastingRatingScore } from "@/lib/tasting/rating";
import { getSubscriberAuthors, SUBSCRIBER_AUTHOR_DENIED } from "@/lib/subscription/author-access";
import { db } from "@/src/db";
import {
  authorSites,
  betaFeedbackDismissals,
  documents,
  librarySaves,
  tastingChapters,
  tastingComments,
  tastingRatings,
  tastingShares,
  tastingViews,
  userAvatars,
  userPreferences,
  users,
} from "@/src/db/schema";

export type AuthorPanelComment = {
  id: string;
  chapterId: string;
  manuscriptId: string;
  body: string;
  quote: string | null;
  createdAt: string;
  readerId: string;
  readerName: string;
  readerImage: string | null;
  author: boolean;
  beta: boolean;
  bookTitle: string;
  chapterTitle: string;
  reaction: TastingRatingScore | null;
  featured: boolean;
};

export type AuthorPanelText = {
  chapterId: string;
  bookTitle: string;
  chapterTitle: string;
  formLabel: string;
  status: TastingCirculationStatus;
  views: number;
  comments: number;
  ratings: number;
};

export type AuthorPanelActivity = {
  total: number;
  views: number;
  saves: number;
  comments: number;
  ratings: number;
  shares: number;
  texts: number;
};

export async function getAuthorPanel(authorId: string): Promise<{
  activity: AuthorPanelActivity;
  texts: AuthorPanelText[];
  comments: AuthorPanelComment[];
  sections: AuthorPanelSectionState;
}> {
  const [
    views,
    saves,
    commentCount,
    ratings,
    shares,
    texts,
    textCount,
    comments,
    sections,
  ] = await Promise.all([
      countOnAuthorTexts(authorId, tastingViews, tastingViews.chapterId),
      countOnAuthorTexts(authorId, librarySaves, librarySaves.chapterId),
      countOnAuthorTexts(authorId, tastingComments, tastingComments.chapterId),
      countOnAuthorTexts(authorId, tastingRatings, tastingRatings.chapterId),
      countOnAuthorTexts(authorId, tastingShares, tastingShares.chapterId),
      listAuthorTastingTexts(authorId),
      countAuthorTexts(authorId),
      listAuthorTastingComments(authorId),
      getAuthorPanelSections(authorId),
    ]);

  return {
    activity: {
      views,
      saves,
      comments: commentCount,
      ratings,
      shares,
      texts: textCount,
      total: views + saves + commentCount + ratings + shares,
    },
    texts,
    comments,
    sections,
  };
}

async function countAuthorTexts(authorId: string) {
  const [row] = await db
    .select({ value: count() })
    .from(tastingChapters)
    .where(
      and(
        eq(tastingChapters.authorId, authorId),
        eq(tastingChapters.status, "active"),
      ),
    );
  return asCount(row?.value);
}

async function countOnAuthorTexts(
  authorId: string,
  source: PgTable,
  chapterId: AnyColumn,
) {
  const [row] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(source)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, chapterId))
    .where(eq(tastingChapters.authorId, authorId));
  return asCount(row?.value);
}

async function listAuthorTastingTexts(authorId: string): Promise<AuthorPanelText[]> {
  const [rows, views, comments, ratings] = await Promise.all([
    db
      .select({
        chapterId: tastingChapters.chapterId,
        bookTitle: tastingChapters.bookTitle,
        chapterTitle: tastingChapters.chapterTitle,
        status: tastingChapters.status,
        templateId: sql<string>`coalesce(${documents.structure}->>'templateId', 'freeform')`,
      })
      .from(tastingChapters)
      .innerJoin(documents, eq(documents.id, tastingChapters.manuscriptId))
      .where(eq(tastingChapters.authorId, authorId))
      .orderBy(asc(tastingChapters.bookTitle), asc(tastingChapters.chapterTitle)),
    countByChapter(authorId, tastingViews, tastingViews.chapterId),
    countByChapter(authorId, tastingComments, tastingComments.chapterId),
    countByChapter(authorId, tastingRatings, tastingRatings.chapterId),
  ]);

  return rows.map((row) => ({
    chapterId: row.chapterId,
    bookTitle: row.bookTitle,
    chapterTitle: row.chapterTitle,
    formLabel: tastingFormLabel(row.templateId),
    status: isTastingCirculationStatus(row.status) ? row.status : "active",
    views: views.get(row.chapterId) ?? 0,
    comments: comments.get(row.chapterId) ?? 0,
    ratings: ratings.get(row.chapterId) ?? 0,
  }));
}

async function countByChapter(authorId: string, source: PgTable, chapterId: PgColumn) {
  const rows = await db
    .select({
      chapterId,
      value: sql<number>`count(*)::int`,
    })
    .from(source)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, chapterId))
    .where(eq(tastingChapters.authorId, authorId))
    .groupBy(chapterId);

  return new Map(rows.map((row) => [String(row.chapterId), asCount(row.value)]));
}

async function listAuthorTastingComments(authorId: string): Promise<AuthorPanelComment[]> {
  const rows = await db
    .select({
      id: tastingComments.id,
      chapterId: tastingComments.chapterId,
      manuscriptId: tastingChapters.manuscriptId,
      audience: tastingChapters.audience,
      body: tastingComments.body,
      quote: tastingComments.quote,
      createdAt: tastingComments.createdAt,
      readerName: users.name,
      oauthImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      readerId: tastingComments.userId,
      primaryRole: userPreferences.primaryRole,
      bookTitle: tastingChapters.bookTitle,
      chapterTitle: tastingChapters.chapterTitle,
      score: tastingRatings.score,
      featuredOnSite: tastingComments.featuredOnSite,
    })
    .from(tastingComments)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
    .innerJoin(users, eq(users.id, tastingComments.userId))
    .leftJoin(userAvatars, eq(userAvatars.userId, tastingComments.userId))
    .leftJoin(userPreferences, eq(userPreferences.userId, tastingComments.userId))
    .leftJoin(
      tastingRatings,
      and(
        eq(tastingRatings.chapterId, tastingComments.chapterId),
        eq(tastingRatings.userId, tastingComments.userId),
      ),
    )
    .where(eq(tastingChapters.authorId, authorId))
    .orderBy(desc(tastingComments.createdAt));

  return rows.map((row) => ({
    id: row.id,
    chapterId: row.chapterId,
    manuscriptId: row.manuscriptId,
    body: row.body,
    quote: row.quote,
    createdAt: row.createdAt.toISOString(),
    readerId: row.readerId,
    readerName: readerName(row.readerName, row.primaryRole),
    author: row.primaryRole === "author",
    beta: row.audience === "beta",
    readerImage: readerImage(row.readerId, row.avatarUpdatedAt, row.oauthImage),
    bookTitle: row.bookTitle,
    chapterTitle: row.chapterTitle,
    reaction: row.score != null && isTastingRatingScore(row.score) ? row.score : null,
    featured: row.featuredOnSite,
  }));
}

export const FEATURED_READER_COMMENT_MAX = 12;

export async function setOwnedCommentFeatured(commentId: string, featured: boolean) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || !isUserId(commentId)) {
    return { ok: false as const, error: "Este comentário não está mais disponível." };
  }
  if (!(await getSubscriberAuthors(userId))) {
    return { ok: false as const, error: SUBSCRIBER_AUTHOR_DENIED };
  }

  const [comment] = await db
    .select({
      id: tastingComments.id,
      featuredOnSite: tastingComments.featuredOnSite,
    })
    .from(tastingComments)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
    .where(and(eq(tastingComments.id, commentId), eq(tastingChapters.authorId, userId)))
    .limit(1);

  if (!comment) {
    return { ok: false as const, error: "Este comentário não está mais disponível." };
  }

  if (featured && !comment.featuredOnSite) {
    const [row] = await db
      .select({ value: sql<number>`count(*)::int` })
      .from(tastingComments)
      .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
      .where(
        and(eq(tastingChapters.authorId, userId), eq(tastingComments.featuredOnSite, true)),
      );
    if (asCount(row?.value) >= FEATURED_READER_COMMENT_MAX) {
      return {
        ok: false as const,
        error: `A página pode exibir até ${FEATURED_READER_COMMENT_MAX} comentários.`,
      };
    }
  }

  await db
    .update(tastingComments)
    .set({ featuredOnSite: featured })
    .where(eq(tastingComments.id, commentId));

  const [site] = await db
    .select({ slug: authorSites.slug })
    .from(authorSites)
    .where(eq(authorSites.userId, userId))
    .limit(1);

  return { ok: true as const, featured, slug: site?.slug ?? null };
}

async function getAuthorPanelSections(authorId: string) {
  const [row] = await db
    .select({ sections: userPreferences.authorPanelSections })
    .from(userPreferences)
    .where(eq(userPreferences.userId, authorId))
    .limit(1);

  return normalizeAuthorPanelSections(row?.sections);
}

export async function updateOwnedAuthorPanelSections(sections: unknown) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || !(await getSubscriberAuthors(userId))) return false;

  const next = normalizeAuthorPanelSections(sections);
  const [updated] = await db
    .update(userPreferences)
    .set({ authorPanelSections: next })
    .where(eq(userPreferences.userId, userId))
    .returning({ userId: userPreferences.userId });

  return Boolean(updated);
}

function readerName(name: string | null, primaryRole: string | null) {
  return name?.trim() || (primaryRole === "author" ? "Autor" : "Leitor");
}

function readerImage(
  userId: string,
  avatarUpdatedAt: Date | null,
  oauthImage: string | null,
) {
  return avatarUpdatedAt ? avatarSrc(userId, avatarUpdatedAt) : oauthImage;
}

export const countUnseenAuthorComments = cache(async (authorId: string) => {
  const [row] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(tastingComments)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
    .leftJoin(userPreferences, eq(userPreferences.userId, authorId))
    .where(
      and(
        eq(tastingChapters.authorId, authorId),
        sql`(
          ${userPreferences.authorPanelSeenAt} is null
          or ${tastingComments.createdAt} > ${userPreferences.authorPanelSeenAt}
        )`,
        notExists(
          db
            .select({ commentId: betaFeedbackDismissals.commentId })
            .from(betaFeedbackDismissals)
            .where(
              and(
                eq(betaFeedbackDismissals.commentId, tastingComments.id),
                eq(betaFeedbackDismissals.authorId, authorId),
              ),
            ),
        ),
      ),
    );

  return asCount(row?.value);
});

export async function markAuthorPanelSeen(authorId: string) {
  await db
    .update(userPreferences)
    .set({ authorPanelSeenAt: new Date() })
    .where(eq(userPreferences.userId, authorId));
}

function asCount(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

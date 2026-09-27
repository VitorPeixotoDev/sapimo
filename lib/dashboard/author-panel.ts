import { and, count, desc, eq, gt, sql, type AnyColumn } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { avatarSrc } from "@/lib/avatar/constants";
import { db } from "@/src/db";
import {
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
  body: string;
  quote: string | null;
  createdAt: string;
  readerId: string;
  readerName: string;
  readerImage: string | null;
  author: boolean;
  bookTitle: string;
  chapterTitle: string;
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
  comments: AuthorPanelComment[];
}> {
  const [views, saves, commentCount, ratings, shares, texts, comments] =
    await Promise.all([
      countOnAuthorTexts(authorId, tastingViews, tastingViews.chapterId),
      countOnAuthorTexts(authorId, librarySaves, librarySaves.chapterId),
      countOnAuthorTexts(authorId, tastingComments, tastingComments.chapterId),
      countOnAuthorTexts(authorId, tastingRatings, tastingRatings.chapterId),
      countOnAuthorTexts(authorId, tastingShares, tastingShares.chapterId),
      countAuthorTexts(authorId),
      listAuthorTastingComments(authorId),
    ]);

  return {
    activity: {
      views,
      saves,
      comments: commentCount,
      ratings,
      shares,
      texts,
      total: views + saves + commentCount + ratings + shares,
    },
    comments,
  };
}

async function countAuthorTexts(authorId: string) {
  const [row] = await db
    .select({ value: count() })
    .from(tastingChapters)
    .where(eq(tastingChapters.authorId, authorId));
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

async function listAuthorTastingComments(authorId: string): Promise<AuthorPanelComment[]> {
  const rows = await db
    .select({
      id: tastingComments.id,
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
    })
    .from(tastingComments)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
    .innerJoin(users, eq(users.id, tastingComments.userId))
    .leftJoin(userAvatars, eq(userAvatars.userId, tastingComments.userId))
    .leftJoin(userPreferences, eq(userPreferences.userId, tastingComments.userId))
    .where(eq(tastingChapters.authorId, authorId))
    .orderBy(desc(tastingComments.createdAt));

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    quote: row.quote,
    createdAt: row.createdAt.toISOString(),
    readerId: row.readerId,
    readerName: row.readerName?.trim() || (row.primaryRole === "author" ? "Autor" : "Leitor"),
    author: row.primaryRole === "author",
    readerImage: row.avatarUpdatedAt
      ? avatarSrc(row.readerId, row.avatarUpdatedAt)
      : row.oauthImage,
    bookTitle: row.bookTitle,
    chapterTitle: row.chapterTitle,
  }));
}

export async function countUnseenAuthorComments(authorId: string) {
  const [prefs] = await db
    .select({ seenAt: userPreferences.authorPanelSeenAt })
    .from(userPreferences)
    .where(eq(userPreferences.userId, authorId))
    .limit(1);

  const filters = [eq(tastingChapters.authorId, authorId)];
  if (prefs?.seenAt) filters.push(gt(tastingComments.createdAt, prefs.seenAt));

  const [row] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(tastingComments)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
    .where(and(...filters));

  return asCount(row?.value);
}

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

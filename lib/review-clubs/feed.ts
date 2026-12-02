import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { and, asc, desc, eq, exists, inArray, lt, not, or, sql } from "drizzle-orm";
import { avatarSrc } from "@/lib/avatar/constants";
import { REVIEW_FEED_PAGE_SIZE } from "@/lib/review-clubs/limits";
import { reviewClubHref } from "@/lib/review-clubs/paths";
import type {
  DiscoveryReview,
  ReviewClubSearchHit,
  ReviewFeedComment,
  ReviewFeedReply,
  ReviewFeedReview,
} from "@/lib/review-clubs/types";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { db } from "@/src/db";
import {
  reviewClubComments,
  reviewClubFollows,
  reviewClubReviewLoves,
  reviewClubReviews,
  reviewClubs,
  userAvatars,
  userPreferences,
  users,
} from "@/src/db/schema";

const NAME_FOLDS = "áàâãäéèêëíìîïóòôõöúùûüçñ";
const NAME_ASCII = "aaaaaeeeeiiiiooooouuuucn";

export async function listFollowedReviews(viewerId: string, before: Date | null) {
  return listScopedReviews(viewerId, "following", before);
}

export async function listDiscoveryReviews(viewerId: string, before: Date | null) {
  return listScopedReviews(viewerId, "discovery", before);
}

export async function getOlderFollowedReviews(before: string) {
  const viewer = await requireDashboardViewer();
  const cursor = parseCursor(before);
  if (!cursor) return { ok: false as const, error: "Não foi possível carregar mais resenhas." };
  const page = await listFollowedReviews(viewer.userId, cursor);
  return { ok: true as const, reviews: page.reviews, hasMore: page.hasMore };
}

export async function getOlderDiscoveryReviews(before: string) {
  const viewer = await requireDashboardViewer();
  const cursor = parseCursor(before);
  if (!cursor) return { ok: false as const, error: "Não foi possível carregar mais resenhas." };
  const page = await listDiscoveryReviews(viewer.userId, cursor);
  return { ok: true as const, reviews: page.reviews, hasMore: page.hasMore };
}

export async function searchReviewClubs(query: string): Promise<ReviewClubSearchHit[]> {
  const viewer = await requireDashboardViewer();
  const folded = foldQuery(query);
  if (folded.length < 2) return [];

  const pattern = `%${escapeLike(folded)}%`;
  const prefix = `${escapeLike(folded)}%`;
  const nameFold = foldedColumn(reviewClubs.name);
  const descriptionFold = foldedColumn(reviewClubs.description);
  const creatorFold = foldedColumn(users.name);
  const usernameFold = foldedColumn(users.username);

  const rows = await db
    .select({
      clubId: reviewClubs.id,
      name: reviewClubs.name,
      slug: reviewClubs.slug,
      description: reviewClubs.description,
      avatarImage: reviewClubs.avatarImage,
      creatorId: users.id,
      creatorName: users.name,
      username: users.username,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      role: reviewClubFollows.role,
    })
    .from(reviewClubs)
    .innerJoin(users, eq(users.id, reviewClubs.creatorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(
      reviewClubFollows,
      and(
        eq(reviewClubFollows.clubId, reviewClubs.id),
        eq(reviewClubFollows.userId, viewer.userId),
      ),
    )
    .where(
      or(
        sql`${nameFold} like ${pattern} escape '\\'`,
        sql`${descriptionFold} like ${pattern} escape '\\'`,
        sql`${creatorFold} like ${pattern} escape '\\'`,
        sql`${usernameFold} like ${pattern} escape '\\'`,
      ),
    )
    .orderBy(
      sql`case
        when ${usernameFold} = ${folded} then 0
        when ${usernameFold} like ${prefix} escape '\\' then 1
        when ${nameFold} like ${prefix} escape '\\' then 2
        else 3
      end`,
      asc(reviewClubs.name),
    )
    .limit(20);

  return rows.map((row) => ({
    clubId: row.clubId,
    name: row.name,
    slug: row.slug,
    description: row.description,
    creatorName: row.creatorName?.trim() || "Leitor",
    username: row.username,
    image:
      row.avatarImage ??
      (row.avatarUpdatedAt ? avatarSrc(row.creatorId, row.avatarUpdatedAt) : row.image),
    following: row.role !== null,
    owned: row.role === "owner",
    href: reviewClubHref(row.slug),
  }));
}

async function listScopedReviews(
  viewerId: string,
  scope: "following" | "discovery",
  before: Date | null,
) {
  const followed = exists(
    db
      .select({ clubId: reviewClubFollows.clubId })
      .from(reviewClubFollows)
      .where(
        and(
          eq(reviewClubFollows.userId, viewerId),
          eq(reviewClubFollows.clubId, reviewClubReviews.clubId),
        ),
      ),
  );
  const filters = [scope === "following" ? followed : not(followed)];
  if (before) filters.push(lt(reviewClubReviews.createdAt, before));

  const rows = await db
    .select({
      id: reviewClubReviews.id,
      title: reviewClubReviews.title,
      content: reviewClubReviews.content,
      coverImage: reviewClubReviews.coverImage,
      createdAt: reviewClubReviews.createdAt,
      updatedAt: reviewClubReviews.updatedAt,
      authorId: reviewClubReviews.authorId,
      clubId: reviewClubs.id,
      clubSlug: reviewClubs.slug,
      clubName: reviewClubs.name,
      authorName: users.name,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      authorRole: userPreferences.primaryRole,
      followRole: sql<string | null>`(
        select "reviewClubFollows"."role" from "reviewClubFollows"
        where "reviewClubFollows"."clubId" = ${reviewClubs.id}
          and "reviewClubFollows"."userId" = ${viewerId}
        limit 1
      )`,
    })
    .from(reviewClubReviews)
    .innerJoin(reviewClubs, eq(reviewClubs.id, reviewClubReviews.clubId))
    .innerJoin(users, eq(users.id, reviewClubReviews.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(and(...filters))
    .orderBy(desc(reviewClubReviews.createdAt))
    .limit(REVIEW_FEED_PAGE_SIZE + 1);

  const hasMore = rows.length > REVIEW_FEED_PAGE_SIZE;
  const page = rows.slice(0, REVIEW_FEED_PAGE_SIZE);
  const reviewsById = await hydrateReviews(viewerId, page);

  const reviews: DiscoveryReview[] = page.map((row) => ({
    clubId: row.clubId,
    clubSlug: row.clubSlug,
    clubName: row.clubName,
    authorId: row.authorId,
    authorName: row.authorName?.trim() || "Leitor",
    authorImage: row.avatarUpdatedAt ? avatarSrc(row.authorId, row.avatarUpdatedAt) : row.image,
    isAuthor: row.authorRole === "author",
    following: row.followRole !== null,
    owned: row.followRole === "owner",
    review: reviewsById.get(row.id)!,
  }));

  return { reviews, hasMore };
}

async function hydrateReviews(
  viewerId: string,
  rows: { id: string; title: string; content: string; coverImage: string | null; createdAt: Date; updatedAt: Date }[],
) {
  const map = new Map<string, ReviewFeedReview>();
  if (rows.length === 0) return map;
  const ids = rows.map((row) => row.id);

  const [loveCounts, viewerLoves, commentRows] = await Promise.all([
    db
      .select({
        reviewId: reviewClubReviewLoves.reviewId,
        count: sql<number>`count(*)::int`,
      })
      .from(reviewClubReviewLoves)
      .where(inArray(reviewClubReviewLoves.reviewId, ids))
      .groupBy(reviewClubReviewLoves.reviewId),
    db
      .select({ reviewId: reviewClubReviewLoves.reviewId })
      .from(reviewClubReviewLoves)
      .where(
        and(
          eq(reviewClubReviewLoves.userId, viewerId),
          inArray(reviewClubReviewLoves.reviewId, ids),
        ),
      ),
    db
      .select({
        id: reviewClubComments.id,
        reviewId: reviewClubComments.reviewId,
        parentId: reviewClubComments.parentId,
        content: reviewClubComments.content,
        createdAt: reviewClubComments.createdAt,
        authorId: users.id,
        authorName: users.name,
        image: users.image,
        avatarUpdatedAt: userAvatars.updatedAt,
        authorRole: userPreferences.primaryRole,
      })
      .from(reviewClubComments)
      .innerJoin(users, eq(users.id, reviewClubComments.authorId))
      .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
      .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
      .where(inArray(reviewClubComments.reviewId, ids))
      .orderBy(asc(reviewClubComments.createdAt)),
  ]);

  const loves = new Map(loveCounts.map((row) => [row.reviewId, Number(row.count)]));
  const loved = new Set(viewerLoves.map((row) => row.reviewId));
  const comments = nestFeedComments(commentRows);

  for (const row of rows) {
    map.set(row.id, {
      id: row.id,
      title: row.title,
      content: row.content,
      coverImage: row.coverImage,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      loveCount: loves.get(row.id) ?? 0,
      lovedByViewer: loved.has(row.id),
      comments: comments.get(row.id) ?? [],
    });
  }
  return map;
}

function nestFeedComments(
  rows: {
    id: string;
    reviewId: string;
    parentId: string | null;
    content: string;
    createdAt: Date;
    authorId: string;
    authorName: string | null;
    image: string | null;
    avatarUpdatedAt: Date | null;
    authorRole: string | null;
  }[],
) {
  const byReview = new Map<string, ReviewFeedComment[]>();
  const roots = new Map<string, ReviewFeedComment>();

  for (const row of rows) {
    if (row.parentId) continue;
    const comment: ReviewFeedComment = { ...toReply(row), replies: [] };
    roots.set(row.id, comment);
    const list = byReview.get(row.reviewId) ?? [];
    list.push(comment);
    byReview.set(row.reviewId, list);
  }

  for (const row of rows) {
    if (!row.parentId) continue;
    const parent = roots.get(row.parentId);
    if (!parent) continue;
    parent.replies.push(toReply(row));
  }

  return byReview;
}

function toReply(row: {
  id: string;
  content: string;
  createdAt: Date;
  authorId: string;
  authorName: string | null;
  image: string | null;
  avatarUpdatedAt: Date | null;
  authorRole: string | null;
}): ReviewFeedReply {
  return {
    id: row.id,
    authorId: row.authorId,
    authorName: row.authorName?.trim() || "Leitor",
    authorImage: row.avatarUpdatedAt ? avatarSrc(row.authorId, row.avatarUpdatedAt) : row.image,
    isAuthor: row.authorRole === "author",
    content: row.content,
    createdAt: row.createdAt.toISOString(),
  };
}

function parseCursor(value: string) {
  const cursor = new Date(value);
  return Number.isNaN(cursor.getTime()) ? null : cursor;
}

function foldQuery(value: string) {
  return value
    .trim()
    .replace(/^@+/, "")
    .slice(0, 80)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function foldedColumn(column: AnyPgColumn) {
  return sql`translate(lower(coalesce(${column}, '')), ${NAME_FOLDS}, ${NAME_ASCII})`;
}

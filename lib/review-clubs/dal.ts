import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { avatarSrc } from "@/lib/avatar/constants";
import { prepareCommunityImage } from "@/lib/communities/images";
import { isReviewClubFollower } from "@/lib/review-clubs/access";
import {
  isReviewClubId,
  isReviewClubSlug,
  RESERVED_REVIEW_CLUB_SLUGS,
  REVIEW_CLUB_CREATE_LIMIT,
  REVIEW_CLUB_LIST_LIMIT,
  REVIEW_COMMENT_LIST_LIMIT,
  REVIEW_LIST_LIMIT,
} from "@/lib/review-clubs/limits";
import {
  reviewClubAvatarSrc,
  reviewClubCoverSrc,
  reviewClubHref,
  reviewCoverSrc,
} from "@/lib/review-clubs/paths";
import {
  likeContains,
  normalizeReviewClubDescription,
  normalizeReviewClubName,
  normalizeReviewComment,
  normalizeReviewContent,
  normalizeReviewTitle,
  reviewClubDescriptionError,
  reviewClubNameError,
  reviewCommentError,
  reviewContentError,
  reviewExcerpt,
  reviewTitleError,
  slugifyReviewClubName,
  withReviewClubSlugSuffix,
} from "@/lib/review-clubs/text";
import type {
  ReviewClubCard,
  ReviewClubDetail,
  ReviewClubExploreFilter,
  ReviewClubResult,
  ReviewCommentView,
  ReviewCoverChange,
  ReviewDetail,
  ReviewFeedReply,
  ReviewListItem,
  ReviewPerson,
} from "@/lib/review-clubs/types";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { db } from "@/src/db";
import {
  reviewClubAvatars,
  reviewClubCommentLoves,
  reviewClubComments,
  reviewClubCovers,
  reviewClubFollows,
  reviewClubReviewCovers,
  reviewClubReviewLoves,
  reviewClubReviews,
  reviewClubs,
  userAvatars,
  userPreferences,
  users,
} from "@/src/db/schema";

type PreparedCover = { bytes: Uint8Array; mime: string };

export async function getReviewClubTitle(slug: string) {
  const row = await findClubBySlug(slug);
  return row?.name ?? null;
}

export async function getReviewTitle(slug: string, reviewId: string) {
  if (!isReviewClubSlug(slug) || !isReviewClubId(reviewId)) return null;
  const [row] = await db
    .select({ title: reviewClubReviews.title })
    .from(reviewClubReviews)
    .innerJoin(reviewClubs, eq(reviewClubs.id, reviewClubReviews.clubId))
    .where(and(eq(reviewClubs.slug, slug), eq(reviewClubReviews.id, reviewId)))
    .limit(1);
  return row?.title ?? null;
}

export async function countCreatedReviewClubs(userId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reviewClubs)
    .where(eq(reviewClubs.creatorId, userId));
  return Number(row?.count ?? 0);
}

export async function listOwnedReviewClubs(userId: string) {
  return db
    .select({ name: reviewClubs.name, slug: reviewClubs.slug })
    .from(reviewClubs)
    .where(eq(reviewClubs.creatorId, userId))
    .orderBy(asc(reviewClubs.name));
}

export async function listReviewClubs(
  viewerId: string,
  query: string,
  filter: ReviewClubExploreFilter,
) {
  const term = query.replace(/\s+/g, " ").trim().slice(0, 80);
  const filters = [];
  if (term) {
    const pattern = likeContains(term);
    filters.push(
      or(ilike(reviewClubs.name, pattern), ilike(reviewClubs.description, pattern)),
    );
  }
  if (filter === "minhas") {
    filters.push(sql`exists (
      select 1 from "reviewClubFollows"
      where "reviewClubFollows"."clubId" = ${reviewClubs.id}
        and "reviewClubFollows"."userId" = ${viewerId}
    )`);
  }

  const rows = await db
    .select({
      id: reviewClubs.id,
      name: reviewClubs.name,
      slug: reviewClubs.slug,
      description: reviewClubs.description,
      followerCount: sql<number>`(
        select count(*)::int from "reviewClubFollows"
        where "reviewClubFollows"."clubId" = ${reviewClubs.id}
      )`,
      reviewCount: sql<number>`(
        select count(*)::int from "reviewClubReviews"
        where "reviewClubReviews"."clubId" = ${reviewClubs.id}
      )`,
    })
    .from(reviewClubs)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(reviewClubs.createdAt))
    .limit(REVIEW_CLUB_LIST_LIMIT);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    followerCount: Number(row.followerCount ?? 0),
    reviewCount: Number(row.reviewCount ?? 0),
  })) satisfies ReviewClubCard[];
}

export async function getReviewClub(slug: string, viewerId: string) {
  return loadClub(slug, viewerId);
}

export async function getReviewClubPage(slug: string, viewerId: string, page = 0) {
  const club = await loadClub(slug, viewerId);
  if (!club) return null;
  const reviewPage = await listReviews(club.id, page);
  return { club, page, ...reviewPage };
}

export async function getReviewPage(
  slug: string,
  reviewId: string,
  viewerId: string,
  commentPage = 0,
) {
  if (!isReviewClubSlug(slug) || !isReviewClubId(reviewId)) return null;
  const club = await loadClub(slug, viewerId);
  if (!club) return null;
  const review = await loadReview(club.id, reviewId, viewerId);
  if (!review) return null;
  const comments = await listComments(review.id, viewerId, commentPage);
  return { club, review, ...comments };
}

export async function getReviewCover(reviewId: string) {
  if (!isReviewClubId(reviewId)) return null;
  const [row] = await db
    .select({
      bytes: reviewClubReviewCovers.bytes,
      mime: reviewClubReviewCovers.mime,
      updatedAt: reviewClubReviewCovers.updatedAt,
    })
    .from(reviewClubReviewCovers)
    .where(eq(reviewClubReviewCovers.reviewId, reviewId))
    .limit(1);
  return row ?? null;
}

export async function getReviewClubCover(clubId: string) {
  if (!isReviewClubId(clubId)) return null;
  const [row] = await db
    .select({
      bytes: reviewClubCovers.bytes,
      mime: reviewClubCovers.mime,
      updatedAt: reviewClubCovers.updatedAt,
    })
    .from(reviewClubCovers)
    .where(eq(reviewClubCovers.clubId, clubId))
    .limit(1);
  return row ?? null;
}

export async function getReviewClubAvatar(clubId: string) {
  if (!isReviewClubId(clubId)) return null;
  const [row] = await db
    .select({
      bytes: reviewClubAvatars.bytes,
      mime: reviewClubAvatars.mime,
      updatedAt: reviewClubAvatars.updatedAt,
    })
    .from(reviewClubAvatars)
    .where(eq(reviewClubAvatars.clubId, clubId))
    .limit(1);
  return row ?? null;
}

export async function createReviewClub(input: {
  name: string;
  description: string;
  coverDataUrl?: string | null;
  avatarDataUrl?: string | null;
}): Promise<ReviewClubResult<{ href: string; slug: string }>> {
  const viewer = await requireDashboardViewer();
  const limitReached = await createLimitError(viewer.userId);
  if (limitReached) return { ok: false, error: limitReached };

  const name = normalizeReviewClubName(input.name);
  const description = normalizeReviewClubDescription(input.description);
  const nameError = reviewClubNameError(name);
  if (nameError) return { ok: false, error: nameError };
  const descriptionError = reviewClubDescriptionError(description);
  if (descriptionError) return { ok: false, error: descriptionError };

  const cover = await prepareClubImage(input.coverDataUrl ?? null, "cover");
  if (!cover.ok) return cover;
  const avatar = await prepareClubImage(input.avatarDataUrl ?? null, "avatar");
  if (!avatar.ok) return avatar;

  const limitStillReached = await createLimitError(viewer.userId);
  if (limitStillReached) return { ok: false, error: limitStillReached };

  const id = crypto.randomUUID();
  const now = new Date();
  const slug = await allocateSlug(name);

  try {
    await db.insert(reviewClubs).values({
      id,
      name,
      slug,
      description,
      creatorId: viewer.userId,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: "Não foi possível criar o clube. Tente de novo." };
    }
    throw error;
  }

  try {
    await db.insert(reviewClubFollows).values({
      clubId: id,
      userId: viewer.userId,
      role: "owner",
      followedAt: now,
    });
  } catch (error) {
    await db.delete(reviewClubs).where(eq(reviewClubs.id, id));
    throw error;
  }

  try {
    if (cover.image) await writeClubImage(id, "cover", cover.image, now);
    if (avatar.image) await writeClubImage(id, "avatar", avatar.image, now);
  } catch (error) {
    await db.delete(reviewClubs).where(eq(reviewClubs.id, id));
    throw error;
  }

  return { ok: true, href: reviewClubHref(slug), slug };
}

export async function updateReviewClub(
  slug: string,
  input: {
    name: string;
    description: string;
    cover: ReviewCoverChange;
    avatar: ReviewCoverChange;
  },
): Promise<ReviewClubResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const club = await findClubBySlug(slug);
  if (!club) return { ok: false, error: "Clube não encontrado." };

  const role = await followRole(club.id, viewer.userId);
  if (role !== "owner") {
    return { ok: false, error: "Só quem criou o clube pode editá-lo." };
  }

  const name = normalizeReviewClubName(input.name);
  const description = normalizeReviewClubDescription(input.description);
  const nameError = reviewClubNameError(name);
  if (nameError) return { ok: false, error: nameError };
  const descriptionError = reviewClubDescriptionError(description);
  if (descriptionError) return { ok: false, error: descriptionError };

  const cover = await prepareClubImageChange(input.cover, "cover");
  if (!cover.ok) return cover;
  const avatar = await prepareClubImageChange(input.avatar, "avatar");
  if (!avatar.ok) return avatar;

  const now = new Date();
  await db
    .update(reviewClubs)
    .set({ name, description, updatedAt: now })
    .where(eq(reviewClubs.id, club.id));

  await applyClubImageChange(club.id, "cover", cover.change, now);
  await applyClubImageChange(club.id, "avatar", avatar.change, now);

  return { ok: true, slug: club.slug };
}

export async function deleteReviewClub(slug: string): Promise<ReviewClubResult> {
  const viewer = await requireDashboardViewer();
  const club = await findClubBySlug(slug);
  if (!club) return { ok: false, error: "Clube não encontrado." };

  const role = await followRole(club.id, viewer.userId);
  if (role !== "owner") {
    return { ok: false, error: "Só quem criou o clube pode apagá-lo." };
  }

  await db.delete(reviewClubs).where(eq(reviewClubs.id, club.id));
  return { ok: true };
}

export async function followReviewClub(
  slug: string,
): Promise<ReviewClubResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const club = await findClubBySlug(slug);
  if (!club) return { ok: false, error: "Clube não encontrado." };

  const role = await followRole(club.id, viewer.userId);
  if (role) return { ok: true, slug: club.slug };

  await db
    .insert(reviewClubFollows)
    .values({
      clubId: club.id,
      userId: viewer.userId,
      role: "follower",
      followedAt: new Date(),
    })
    .onConflictDoNothing();

  return { ok: true, slug: club.slug };
}

export async function unfollowReviewClub(
  slug: string,
): Promise<ReviewClubResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const club = await findClubBySlug(slug);
  if (!club) return { ok: false, error: "Clube não encontrado." };

  const role = await followRole(club.id, viewer.userId);
  if (!role) return { ok: true, slug: club.slug };
  if (role === "owner") {
    return { ok: false, error: "Quem criou o clube permanece nele." };
  }

  await db
    .delete(reviewClubFollows)
    .where(
      and(eq(reviewClubFollows.clubId, club.id), eq(reviewClubFollows.userId, viewer.userId)),
    );

  return { ok: true, slug: club.slug };
}

export async function createReview(
  slug: string,
  input: { title: string; content: string; coverDataUrl: string | null },
): Promise<ReviewClubResult<{ slug: string; reviewId: string }>> {
  const viewer = await requireDashboardViewer();
  const club = await findClubBySlug(slug);
  if (!club) return { ok: false, error: "Clube não encontrado." };

  const role = await followRole(club.id, viewer.userId);
  if (role !== "owner") {
    return { ok: false, error: "Só quem criou o clube publica resenhas." };
  }

  const title = normalizeReviewTitle(input.title);
  const content = normalizeReviewContent(input.content);
  const titleError = reviewTitleError(title);
  if (titleError) return { ok: false, error: titleError };
  const contentError = reviewContentError(content);
  if (contentError) return { ok: false, error: contentError };

  const cover = await prepareCover(input.coverDataUrl);
  if (!cover.ok) return cover;

  const now = new Date();
  const reviewId = crypto.randomUUID();
  await db.insert(reviewClubReviews).values({
    id: reviewId,
    clubId: club.id,
    authorId: viewer.userId,
    title,
    content,
    coverImage: cover.image ? reviewCoverSrc(reviewId, now) : null,
    createdAt: now,
    updatedAt: now,
  });
  if (cover.image) {
    try {
      await db.insert(reviewClubReviewCovers).values({
        reviewId,
        bytes: cover.image.bytes,
        mime: cover.image.mime,
        updatedAt: now,
      });
    } catch {
      await db.delete(reviewClubReviews).where(eq(reviewClubReviews.id, reviewId));
      return { ok: false, error: "Não foi possível salvar a capa da resenha." };
    }
  }

  return { ok: true, slug: club.slug, reviewId };
}

export async function updateReview(
  reviewId: string,
  input: { title: string; content: string; cover: ReviewCoverChange },
): Promise<ReviewClubResult<{ slug: string; reviewId: string }>> {
  const viewer = await requireDashboardViewer();
  const review = await findReview(reviewId);
  if (!review) return { ok: false, error: "Resenha não encontrada." };
  if (review.authorId !== viewer.userId) {
    return { ok: false, error: "Só quem escreveu a resenha pode editá-la." };
  }

  const title = normalizeReviewTitle(input.title);
  const content = normalizeReviewContent(input.content);
  const titleError = reviewTitleError(title);
  if (titleError) return { ok: false, error: titleError };
  const contentError = reviewContentError(content);
  if (contentError) return { ok: false, error: contentError };

  const cover = await prepareCoverChange(input.cover);
  if (!cover.ok) return cover;

  const now = new Date();
  await db
    .update(reviewClubReviews)
    .set({ title, content, updatedAt: now })
    .where(eq(reviewClubReviews.id, review.id));
  await applyCoverChange(review.id, cover.change, now);

  return { ok: true, slug: review.slug, reviewId: review.id };
}

export async function deleteReview(
  reviewId: string,
): Promise<ReviewClubResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const review = await findReview(reviewId);
  if (!review) return { ok: false, error: "Resenha não encontrada." };
  if (review.authorId !== viewer.userId) {
    return { ok: false, error: "Só quem escreveu a resenha pode apagá-la." };
  }

  await db.delete(reviewClubReviews).where(eq(reviewClubReviews.id, review.id));
  return { ok: true, slug: review.slug };
}

export async function toggleReviewLove(
  reviewId: string,
): Promise<ReviewClubResult<{ slug: string; reviewId: string; loved: boolean; loveCount: number }>> {
  const viewer = await requireDashboardViewer();
  const review = await findReview(reviewId);
  if (!review) return { ok: false, error: "Resenha não encontrada." };

  const role = await followRole(review.clubId, viewer.userId);
  if (!isReviewClubFollower(role)) {
    return { ok: false, error: "Siga o clube para marcar amei." };
  }

  const loved = await toggleReviewLoveRow(review.id, viewer.userId);
  const loveCount = await countReviewLoves(review.id);
  return { ok: true, slug: review.slug, reviewId: review.id, loved, loveCount };
}

export async function createReviewComment(
  reviewId: string,
  content: string,
  parentId: string | null = null,
): Promise<
  ReviewClubResult<{
    slug: string;
    reviewId: string;
    comment: ReviewFeedReply & { parentId: string | null };
  }>
> {
  const viewer = await requireDashboardViewer();
  const review = await findReview(reviewId);
  if (!review) return { ok: false, error: "Resenha não encontrada." };

  const role = await followRole(review.clubId, viewer.userId);
  if (!isReviewClubFollower(role)) {
    return { ok: false, error: "Siga o clube para comentar." };
  }

  const parent = parentId?.trim() || null;
  if (parent) {
    if (viewer.userId !== review.authorId) {
      return { ok: false, error: "Só quem escreveu a resenha responde um comentário." };
    }
    if (!isReviewClubId(parent)) return { ok: false, error: "Comentário não encontrado." };
    const target = await findComment(parent);
    if (!target || target.reviewId !== review.id || target.parentId) {
      return { ok: false, error: "Comentário não encontrado." };
    }
  }

  const normalized = normalizeReviewComment(content);
  const contentError = reviewCommentError(normalized);
  if (contentError) return { ok: false, error: contentError };

  const now = new Date();
  const commentId = crypto.randomUUID();
  await db.insert(reviewClubComments).values({
    id: commentId,
    reviewId: review.id,
    authorId: viewer.userId,
    parentId: parent,
    content: normalized,
    createdAt: now,
    updatedAt: now,
  });

  const [person] = await db
    .select({
      name: users.name,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      role: userPreferences.primaryRole,
    })
    .from(users)
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(eq(users.id, viewer.userId))
    .limit(1);

  return {
    ok: true,
    slug: review.slug,
    reviewId: review.id,
    comment: {
      id: commentId,
      parentId: parent,
      authorId: viewer.userId,
      authorName: person?.name?.trim() || "Leitor",
      authorImage: person?.avatarUpdatedAt
        ? avatarSrc(viewer.userId, person.avatarUpdatedAt)
        : person?.image ?? null,
      isAuthor: person?.role === "author",
      content: normalized,
      createdAt: now.toISOString(),
    },
  };
}

export async function updateReviewComment(
  commentId: string,
  content: string,
): Promise<ReviewClubResult<{ slug: string; reviewId: string }>> {
  const viewer = await requireDashboardViewer();
  const comment = await findComment(commentId);
  if (!comment) return { ok: false, error: "Comentário não encontrado." };
  if (comment.authorId !== viewer.userId) {
    return { ok: false, error: "Só quem escreveu o comentário pode editá-lo." };
  }

  const normalized = normalizeReviewComment(content);
  const contentError = reviewCommentError(normalized);
  if (contentError) return { ok: false, error: contentError };

  await db
    .update(reviewClubComments)
    .set({ content: normalized, updatedAt: new Date() })
    .where(eq(reviewClubComments.id, comment.id));

  return { ok: true, slug: comment.slug, reviewId: comment.reviewId };
}

export async function deleteReviewComment(
  commentId: string,
): Promise<ReviewClubResult<{ slug: string; reviewId: string }>> {
  const viewer = await requireDashboardViewer();
  const comment = await findComment(commentId);
  if (!comment) return { ok: false, error: "Comentário não encontrado." };

  const ownComment = comment.authorId === viewer.userId;
  const ownsReview = comment.reviewAuthorId === viewer.userId;
  if (!ownComment && !ownsReview) {
    return { ok: false, error: "Você não pode apagar este comentário." };
  }

  await db.delete(reviewClubComments).where(eq(reviewClubComments.id, comment.id));
  return { ok: true, slug: comment.slug, reviewId: comment.reviewId };
}

export async function toggleCommentLove(
  commentId: string,
): Promise<
  ReviewClubResult<{ slug: string; reviewId: string; loved: boolean; loveCount: number }>
> {
  const viewer = await requireDashboardViewer();
  const comment = await findComment(commentId);
  if (!comment) return { ok: false, error: "Comentário não encontrado." };

  const role = await followRole(comment.clubId, viewer.userId);
  if (!isReviewClubFollower(role)) {
    return { ok: false, error: "Siga o clube para marcar amei." };
  }

  const loved = await toggleCommentLoveRow(comment.id, viewer.userId);
  const loveCount = await countCommentLoves(comment.id);
  return {
    ok: true,
    slug: comment.slug,
    reviewId: comment.reviewId,
    loved,
    loveCount,
  };
}

async function loadClub(slug: string, viewerId: string): Promise<ReviewClubDetail | null> {
  if (!isReviewClubSlug(slug)) return null;
  const [row] = await db
    .select({
      id: reviewClubs.id,
      name: reviewClubs.name,
      slug: reviewClubs.slug,
      description: reviewClubs.description,
      coverImage: reviewClubs.coverImage,
      avatarImage: reviewClubs.avatarImage,
      creatorId: reviewClubs.creatorId,
      createdAt: reviewClubs.createdAt,
      followerCount: sql<number>`(
        select count(*)::int from "reviewClubFollows"
        where "reviewClubFollows"."clubId" = ${reviewClubs.id}
      )`,
      viewerRole: sql<string | null>`(
        select "reviewClubFollows"."role" from "reviewClubFollows"
        where "reviewClubFollows"."clubId" = ${reviewClubs.id}
          and "reviewClubFollows"."userId" = ${viewerId}
        limit 1
      )`,
    })
    .from(reviewClubs)
    .where(eq(reviewClubs.slug, slug))
    .limit(1);
  if (!row) return null;
  const viewerRole = row.viewerRole === "owner" || row.viewerRole === "follower" ? row.viewerRole : null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    coverImage: row.coverImage,
    avatarImage: row.avatarImage,
    creatorId: row.creatorId,
    followerCount: Number(row.followerCount ?? 0),
    viewerRole,
    createdAt: row.createdAt.toISOString(),
  };
}

async function listReviews(clubId: string, page: number) {
  const safePage = Number.isInteger(page) && page > 0 ? page : 0;
  const rows = await db
    .select({
      id: reviewClubReviews.id,
      title: reviewClubReviews.title,
      content: reviewClubReviews.content,
      coverImage: reviewClubReviews.coverImage,
      createdAt: reviewClubReviews.createdAt,
      authorId: users.id,
      authorName: users.name,
      authorImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      authorRole: userPreferences.primaryRole,
      loveCount: sql<number>`(
        select count(*)::int from "reviewClubReviewLoves"
        where "reviewClubReviewLoves"."reviewId" = ${reviewClubReviews.id}
      )`,
      commentCount: sql<number>`(
        select count(*)::int from "reviewClubComments"
        where "reviewClubComments"."reviewId" = ${reviewClubReviews.id}
      )`,
    })
    .from(reviewClubReviews)
    .innerJoin(users, eq(users.id, reviewClubReviews.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(eq(reviewClubReviews.clubId, clubId))
    .orderBy(desc(reviewClubReviews.createdAt))
    .limit(REVIEW_LIST_LIMIT + 1)
    .offset(safePage * REVIEW_LIST_LIMIT);

  const hasMore = rows.length > REVIEW_LIST_LIMIT;
  const visible = rows.slice(0, REVIEW_LIST_LIMIT);
  const reviews: ReviewListItem[] = visible.map((row) => ({
    id: row.id,
    title: row.title,
    excerpt: reviewExcerpt(row.content),
    coverImage: row.coverImage,
    createdAt: row.createdAt.toISOString(),
    loveCount: Number(row.loveCount ?? 0),
    commentCount: Number(row.commentCount ?? 0),
    author: toPerson(row.authorId, row.authorName, row.authorImage, row.avatarUpdatedAt, row.authorRole),
  }));
  return { reviews, hasMoreReviews: hasMore };
}

async function loadReview(
  clubId: string,
  reviewId: string,
  viewerId: string,
): Promise<ReviewDetail | null> {
  const [row] = await db
    .select({
      id: reviewClubReviews.id,
      title: reviewClubReviews.title,
      content: reviewClubReviews.content,
      coverImage: reviewClubReviews.coverImage,
      createdAt: reviewClubReviews.createdAt,
      updatedAt: reviewClubReviews.updatedAt,
      authorId: users.id,
      authorName: users.name,
      authorImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      authorRole: userPreferences.primaryRole,
      loveCount: sql<number>`(
        select count(*)::int from "reviewClubReviewLoves"
        where "reviewClubReviewLoves"."reviewId" = ${reviewClubReviews.id}
      )`,
      lovedByViewer: sql<boolean>`exists (
        select 1 from "reviewClubReviewLoves"
        where "reviewClubReviewLoves"."reviewId" = ${reviewClubReviews.id}
          and "reviewClubReviewLoves"."userId" = ${viewerId}
      )`,
    })
    .from(reviewClubReviews)
    .innerJoin(users, eq(users.id, reviewClubReviews.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(and(eq(reviewClubReviews.clubId, clubId), eq(reviewClubReviews.id, reviewId)))
    .limit(1);
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    coverImage: row.coverImage,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    loveCount: Number(row.loveCount ?? 0),
    lovedByViewer: asBool(row.lovedByViewer),
    author: toPerson(row.authorId, row.authorName, row.authorImage, row.avatarUpdatedAt, row.authorRole),
  };
}

async function listComments(reviewId: string, viewerId: string, page: number) {
  const commentPage = Number.isInteger(page) && page > 0 ? page : 0;
  const roots = await db
    .select(commentColumns(viewerId))
    .from(reviewClubComments)
    .innerJoin(users, eq(users.id, reviewClubComments.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(and(eq(reviewClubComments.reviewId, reviewId), isNull(reviewClubComments.parentId)))
    .orderBy(desc(reviewClubComments.createdAt))
    .limit(REVIEW_COMMENT_LIST_LIMIT + 1)
    .offset(commentPage * REVIEW_COMMENT_LIST_LIMIT);

  const hasMoreComments = roots.length > REVIEW_COMMENT_LIST_LIMIT;
  const visibleRoots = roots.slice(0, REVIEW_COMMENT_LIST_LIMIT).reverse();
  const rootIds = visibleRoots.map((row) => row.id);
  const replies =
    rootIds.length === 0
      ? []
      : await db
          .select(commentColumns(viewerId))
          .from(reviewClubComments)
          .innerJoin(users, eq(users.id, reviewClubComments.authorId))
          .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
          .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
          .where(inArray(reviewClubComments.parentId, rootIds))
          .orderBy(asc(reviewClubComments.createdAt));

  return {
    commentPage,
    comments: nestComments([...visibleRoots, ...replies]),
    hasMoreComments,
  };
}

function commentColumns(viewerId: string) {
  return {
    id: reviewClubComments.id,
    parentId: reviewClubComments.parentId,
    content: reviewClubComments.content,
    createdAt: reviewClubComments.createdAt,
    updatedAt: reviewClubComments.updatedAt,
    authorId: users.id,
    authorName: users.name,
    authorImage: users.image,
    avatarUpdatedAt: userAvatars.updatedAt,
    authorRole: userPreferences.primaryRole,
    loveCount: sql<number>`(
      select count(*)::int from "reviewClubCommentLoves"
      where "reviewClubCommentLoves"."commentId" = ${reviewClubComments.id}
    )`,
    lovedByViewer: sql<boolean>`exists (
      select 1 from "reviewClubCommentLoves"
      where "reviewClubCommentLoves"."commentId" = ${reviewClubComments.id}
        and "reviewClubCommentLoves"."userId" = ${viewerId}
    )`,
  };
}

function nestComments(
  rows: {
    id: string;
    parentId: string | null;
    content: string;
    createdAt: Date;
    updatedAt: Date;
    authorId: string;
    authorName: string | null;
    authorImage: string | null;
    avatarUpdatedAt: Date | null;
    authorRole: string | null;
    loveCount: number;
    lovedByViewer: boolean;
  }[],
) {
  const nodes = new Map<string, ReviewCommentView>();
  for (const row of rows) {
    nodes.set(row.id, {
      id: row.id,
      parentId: row.parentId,
      content: row.content,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      loveCount: Number(row.loveCount ?? 0),
      lovedByViewer: asBool(row.lovedByViewer),
      author: toPerson(
        row.authorId,
        row.authorName,
        row.authorImage,
        row.avatarUpdatedAt,
        row.authorRole,
      ),
      replies: [],
    });
  }

  const roots: ReviewCommentView[] = [];
  for (const row of rows) {
    const node = nodes.get(row.id);
    if (!node) continue;
    if (!row.parentId) {
      roots.push(node);
      continue;
    }
    const parent = nodes.get(row.parentId);
    if (parent && !parent.parentId) parent.replies.push(node);
    else roots.push(node);
  }
  return roots;
}

async function findClubBySlug(slug: string) {
  if (!isReviewClubSlug(slug)) return null;
  const [row] = await db
    .select({
      id: reviewClubs.id,
      slug: reviewClubs.slug,
      name: reviewClubs.name,
    })
    .from(reviewClubs)
    .where(eq(reviewClubs.slug, slug))
    .limit(1);
  return row ?? null;
}

async function findReview(reviewId: string) {
  if (!isReviewClubId(reviewId)) return null;
  const [row] = await db
    .select({
      id: reviewClubReviews.id,
      clubId: reviewClubReviews.clubId,
      authorId: reviewClubReviews.authorId,
      slug: reviewClubs.slug,
    })
    .from(reviewClubReviews)
    .innerJoin(reviewClubs, eq(reviewClubs.id, reviewClubReviews.clubId))
    .where(eq(reviewClubReviews.id, reviewId))
    .limit(1);
  return row ?? null;
}

async function findComment(commentId: string) {
  if (!isReviewClubId(commentId)) return null;
  const [row] = await db
    .select({
      id: reviewClubComments.id,
      reviewId: reviewClubComments.reviewId,
      authorId: reviewClubComments.authorId,
      parentId: reviewClubComments.parentId,
      clubId: reviewClubReviews.clubId,
      reviewAuthorId: reviewClubReviews.authorId,
      slug: reviewClubs.slug,
    })
    .from(reviewClubComments)
    .innerJoin(reviewClubReviews, eq(reviewClubReviews.id, reviewClubComments.reviewId))
    .innerJoin(reviewClubs, eq(reviewClubs.id, reviewClubReviews.clubId))
    .where(eq(reviewClubComments.id, commentId))
    .limit(1);
  return row ?? null;
}

async function followRole(clubId: string, userId: string) {
  const [row] = await db
    .select({ role: reviewClubFollows.role })
    .from(reviewClubFollows)
    .where(and(eq(reviewClubFollows.clubId, clubId), eq(reviewClubFollows.userId, userId)))
    .limit(1);
  return row?.role ?? null;
}

async function createLimitError(userId: string) {
  const created = await countCreatedReviewClubs(userId);
  if (created >= REVIEW_CLUB_CREATE_LIMIT) {
    return `Você já criou ${REVIEW_CLUB_CREATE_LIMIT} clubes de resenhas. Apague um para abrir outro.`;
  }
  return null;
}

async function allocateSlug(name: string) {
  const base = slugifyReviewClubName(name);
  for (let index = 0; index < 40; index += 1) {
    const slug = withReviewClubSlugSuffix(base, index);
    if (RESERVED_REVIEW_CLUB_SLUGS.has(slug) || !isReviewClubSlug(slug)) continue;
    const [existing] = await db
      .select({ id: reviewClubs.id })
      .from(reviewClubs)
      .where(eq(reviewClubs.slug, slug))
      .limit(1);
    if (!existing) return slug;
  }
  return crypto.randomUUID();
}

async function prepareClubImage(dataUrl: string | null, kind: "cover" | "avatar") {
  if (!dataUrl) return { ok: true as const, image: null as PreparedCover | null };
  const image = await prepareCommunityImage(dataUrl, kind === "cover" ? "cover" : "thumb");
  if (!image.ok) return image;
  return { ok: true as const, image: { bytes: image.bytes, mime: image.mime } satisfies PreparedCover };
}

async function prepareClubImageChange(change: ReviewCoverChange, kind: "cover" | "avatar") {
  if (change.type !== "replace") return { ok: true as const, change };
  const image = await prepareClubImage(change.dataUrl, kind);
  if (!image.ok) return image;
  if (!image.image) return { ok: false as const, error: "Escolha uma imagem." };
  return {
    ok: true as const,
    change: { type: "replace" as const, image: image.image },
  };
}

async function applyClubImageChange(
  clubId: string,
  kind: "cover" | "avatar",
  change: { type: "keep" } | { type: "remove" } | { type: "replace"; image: PreparedCover },
  now: Date,
) {
  if (change.type === "keep") return;
  if (change.type === "remove") {
    await clearClubImage(clubId, kind, now);
    return;
  }
  await writeClubImage(clubId, kind, change.image, now);
}

async function writeClubImage(
  clubId: string,
  kind: "cover" | "avatar",
  image: PreparedCover,
  now: Date,
) {
  if (kind === "cover") {
    await db
      .insert(reviewClubCovers)
      .values({ clubId, bytes: image.bytes, mime: image.mime, updatedAt: now })
      .onConflictDoUpdate({
        target: reviewClubCovers.clubId,
        set: { bytes: image.bytes, mime: image.mime, updatedAt: now },
      });
    await db
      .update(reviewClubs)
      .set({ coverImage: reviewClubCoverSrc(clubId, now), updatedAt: now })
      .where(eq(reviewClubs.id, clubId));
    return;
  }

  await db
    .insert(reviewClubAvatars)
    .values({ clubId, bytes: image.bytes, mime: image.mime, updatedAt: now })
    .onConflictDoUpdate({
      target: reviewClubAvatars.clubId,
      set: { bytes: image.bytes, mime: image.mime, updatedAt: now },
    });
  await db
    .update(reviewClubs)
    .set({ avatarImage: reviewClubAvatarSrc(clubId, now), updatedAt: now })
    .where(eq(reviewClubs.id, clubId));
}

async function clearClubImage(clubId: string, kind: "cover" | "avatar", now: Date) {
  if (kind === "cover") {
    await db.delete(reviewClubCovers).where(eq(reviewClubCovers.clubId, clubId));
    await db
      .update(reviewClubs)
      .set({ coverImage: null, updatedAt: now })
      .where(eq(reviewClubs.id, clubId));
    return;
  }

  await db.delete(reviewClubAvatars).where(eq(reviewClubAvatars.clubId, clubId));
  await db
    .update(reviewClubs)
    .set({ avatarImage: null, updatedAt: now })
    .where(eq(reviewClubs.id, clubId));
}

async function prepareCover(dataUrl: string | null) {
  if (!dataUrl) return { ok: true as const, image: null };
  const image = await prepareCommunityImage(dataUrl, "cover");
  if (!image.ok) return image;
  return { ok: true as const, image: { bytes: image.bytes, mime: image.mime } satisfies PreparedCover };
}

async function prepareCoverChange(change: ReviewCoverChange) {
  if (change.type !== "replace") return { ok: true as const, change };
  const image = await prepareCover(change.dataUrl);
  if (!image.ok) return image;
  if (!image.image) return { ok: false as const, error: "Escolha uma imagem de capa." };
  return {
    ok: true as const,
    change: { type: "replace" as const, image: image.image },
  };
}

async function applyCoverChange(
  reviewId: string,
  change: { type: "keep" } | { type: "remove" } | { type: "replace"; image: PreparedCover },
  now: Date,
) {
  if (change.type === "keep") return;
  if (change.type === "remove") {
    await db.delete(reviewClubReviewCovers).where(eq(reviewClubReviewCovers.reviewId, reviewId));
    await db
      .update(reviewClubReviews)
      .set({ coverImage: null, updatedAt: now })
      .where(eq(reviewClubReviews.id, reviewId));
    return;
  }

  await db
    .insert(reviewClubReviewCovers)
    .values({
      reviewId,
      bytes: change.image.bytes,
      mime: change.image.mime,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: reviewClubReviewCovers.reviewId,
      set: {
        bytes: change.image.bytes,
        mime: change.image.mime,
        updatedAt: now,
      },
    });
  await db
    .update(reviewClubReviews)
    .set({ coverImage: reviewCoverSrc(reviewId, now), updatedAt: now })
    .where(eq(reviewClubReviews.id, reviewId));
}

async function toggleReviewLoveRow(reviewId: string, userId: string) {
  const where = and(
    eq(reviewClubReviewLoves.reviewId, reviewId),
    eq(reviewClubReviewLoves.userId, userId),
  );
  const [existing] = await db
    .select({ userId: reviewClubReviewLoves.userId })
    .from(reviewClubReviewLoves)
    .where(where)
    .limit(1);

  if (existing) {
    await db.delete(reviewClubReviewLoves).where(where);
    return false;
  }

  await db
    .insert(reviewClubReviewLoves)
    .values({ reviewId, userId })
    .onConflictDoNothing();
  return true;
}

async function toggleCommentLoveRow(commentId: string, userId: string) {
  const where = and(
    eq(reviewClubCommentLoves.commentId, commentId),
    eq(reviewClubCommentLoves.userId, userId),
  );
  const [existing] = await db
    .select({ userId: reviewClubCommentLoves.userId })
    .from(reviewClubCommentLoves)
    .where(where)
    .limit(1);

  if (existing) {
    await db.delete(reviewClubCommentLoves).where(where);
    return false;
  }

  await db
    .insert(reviewClubCommentLoves)
    .values({ commentId, userId })
    .onConflictDoNothing();
  return true;
}

async function countReviewLoves(reviewId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reviewClubReviewLoves)
    .where(eq(reviewClubReviewLoves.reviewId, reviewId));
  return Number(row?.count ?? 0);
}

async function countCommentLoves(commentId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reviewClubCommentLoves)
    .where(eq(reviewClubCommentLoves.commentId, commentId));
  return Number(row?.count ?? 0);
}

function toPerson(
  id: string,
  name: string | null,
  image: string | null,
  avatarUpdatedAt: Date | null,
  role: string | null,
): ReviewPerson {
  return {
    id,
    name: name?.trim() || "Leitor",
    image: avatarUpdatedAt ? avatarSrc(id, avatarUpdatedAt) : image,
    author: role === "author",
  };
}

function asBool(value: unknown) {
  return value === true || value === "t" || value === "true" || value === 1;
}

function isUniqueViolation(error: unknown) {
  const cause = error instanceof Error && "cause" in error ? String(error.cause) : "";
  const message = `${error instanceof Error ? error.message : String(error)} ${cause}`;
  return message.includes("23505") || message.toLowerCase().includes("duplicate");
}

import { cache } from "react";
import { and, asc, desc, eq, exists, inArray, lt, ne, not, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { avatarSrc } from "@/lib/avatar/constants";
import {
  CLUB_COVER_DATA_URL_MAX,
  CLUB_PAGE_SIZE,
  isUserId,
} from "@/lib/club/limits";
import {
  clubCaptionLengthError,
  normalizeClubCaption,
  normalizeClubComment,
  normalizeClubName,
  clubPostLengthError,
  normalizeClubPost,
} from "@/lib/club/text";
import { authorProfileHref } from "@/lib/authors/paths";
import { clubAuthorHref } from "@/lib/club/paths";
import type {
  ClubCommentView,
  ClubPageData,
  ClubPostView,
  DiscoveryClubPost,
  FollowedClub,
  ProfileSearchHit,
} from "@/lib/club/types";
import { requireAuthorWorkspace, requireDashboardViewer } from "@/lib/dashboard/viewer";
import { getSubscriberAuthors, SUBSCRIBER_AUTHOR_DENIED } from "@/lib/subscription/author-access";
import {
  SITE_IMAGE_MIME_JPEG,
  SITE_IMAGE_MIME_WEBP,
  SITE_IMAGE_PRESETS,
} from "@/lib/author-site/site-image";
import { db } from "@/src/db";
import {
  authorClubCovers,
  authorClubs,
  clubCommentLikes,
  clubComments,
  clubFollows,
  clubPostCovers,
  clubPostLikes,
  clubPostShares,
  clubPosts,
  userAvatars,
  userPreferences,
  users,
} from "@/src/db/schema";

type ClubFailure = { ok: false; error: string };

export async function getClubPage(
  viewerId: string,
  authorId: string,
  canPublish: boolean,
): Promise<ClubPageData | null> {
  if (!isUserId(authorId) || !isUserId(viewerId)) return null;

  const author = await loadPerson(authorId);
  if (!author) return null;

  const [club, followerCount, following, timeline] = await Promise.all([
    loadClub(authorId),
    countFollowers(authorId),
    isFollowing(viewerId, authorId),
    loadTimeline(viewerId, authorId, null),
  ]);

  return {
    authorId,
    authorName: author.name,
    authorImage: author.image,
    canPublish,
    isOwner: viewerId === authorId,
    following,
    followerCount,
    club: club
      ? {
          name: club.name,
          caption: club.caption,
          hasCover: club.hasCover,
          coverUpdatedAt: club.coverUpdatedAt?.toISOString() ?? null,
        }
      : null,
    posts: timeline.posts,
    hasMore: timeline.hasMore,
  };
}

export async function listFollowedClubs(viewerId: string): Promise<FollowedClub[]> {
  if (!isUserId(viewerId)) return [];

  const rows = await db
    .select({
      authorId: authorClubs.userId,
      clubName: authorClubs.name,
      authorName: users.name,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
    })
    .from(clubFollows)
    .innerJoin(authorClubs, eq(authorClubs.userId, clubFollows.authorId))
    .innerJoin(users, eq(users.id, authorClubs.userId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .where(eq(clubFollows.userId, viewerId))
    .orderBy(asc(authorClubs.name));

  return rows.map((row) => ({
    authorId: row.authorId,
    authorName: row.authorName?.trim() || "Autor",
    authorImage: row.avatarUpdatedAt
      ? avatarSrc(row.authorId, row.avatarUpdatedAt)
      : row.image,
    clubName: row.clubName,
    href: clubAuthorHref(row.authorId),
  }));
}

export async function listFollowedClubPosts(viewerId: string, before: Date | null) {
  return listScopedClubPosts(viewerId, "following", before);
}

export async function listDiscoveryClubPosts(viewerId: string, before: Date | null) {
  return listScopedClubPosts(viewerId, "discovery", before);
}

export async function searchAuthorProfiles(query: string): Promise<ProfileSearchHit[]> {
  const viewer = await requireDashboardViewer();
  const folded = foldProfileQuery(query);
  if (folded.length < 2) return [];

  const pattern = `%${escapeLike(folded)}%`;
  const prefix = `${escapeLike(folded)}%`;
  const nameFold = foldedColumn(users.name);
  const clubFold = foldedColumn(authorClubs.name);
  const usernameFold = foldedColumn(users.username);

  const rows = await db
    .select({
      authorId: users.id,
      authorName: users.name,
      username: users.username,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      primaryRole: userPreferences.primaryRole,
      clubName: authorClubs.name,
      followUserId: clubFollows.userId,
    })
    .from(users)
    .innerJoin(userPreferences, eq(userPreferences.userId, users.id))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(authorClubs, eq(authorClubs.userId, users.id))
    .leftJoin(
      clubFollows,
      and(eq(clubFollows.authorId, users.id), eq(clubFollows.userId, viewer.userId)),
    )
    .where(
      and(
        eq(userPreferences.onboardingCompleted, true),
        sql`(${nameFold} like ${pattern} escape '\\' or ${clubFold} like ${pattern} escape '\\' or ${usernameFold} like ${pattern} escape '\\')`,
      ),
    )
    .orderBy(
      sql`case
        when ${users.username} = ${folded} then 0
        when ${users.username} like ${prefix} escape '\\' then 1
        else 2
      end`,
      asc(users.name),
    )
    .limit(20);

  return rows.map((row) => ({
    authorId: row.authorId,
    authorName:
      row.authorName?.trim() || (row.primaryRole === "author" ? "Autor" : "Leitor"),
    username: row.username,
    authorImage: row.avatarUpdatedAt
      ? avatarSrc(row.authorId, row.avatarUpdatedAt)
      : row.image,
    clubName: row.clubName,
    following: row.followUserId !== null,
    isAuthor: row.primaryRole === "author",
    href: authorProfileHref(row.authorId),
  }));
}

async function listScopedClubPosts(
  viewerId: string,
  scope: "following" | "discovery",
  before: Date | null,
) {
  if (!isUserId(viewerId)) return { posts: [] as DiscoveryClubPost[], hasMore: false };

  const followed = exists(
    db
      .select({ authorId: clubFollows.authorId })
      .from(clubFollows)
      .where(
        and(
          eq(clubFollows.userId, viewerId),
          eq(clubFollows.authorId, clubPosts.authorId),
        ),
      ),
  );
  const filters = [];
  if (scope === "following") {
    filters.push(followed);
  } else {
    filters.push(ne(clubPosts.authorId, viewerId));
    filters.push(not(followed));
  }
  if (before) filters.push(lt(clubPosts.createdAt, before));

  const rows = await db
    .select({
      id: clubPosts.id,
      body: clubPosts.body,
      hasCover: clubPosts.hasCover,
      createdAt: clubPosts.createdAt,
      updatedAt: clubPosts.updatedAt,
      authorId: clubPosts.authorId,
      clubName: authorClubs.name,
      authorName: users.name,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
    })
    .from(clubPosts)
    .innerJoin(authorClubs, eq(authorClubs.userId, clubPosts.authorId))
    .innerJoin(users, eq(users.id, clubPosts.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .where(and(...filters))
    .orderBy(desc(clubPosts.createdAt))
    .limit(CLUB_PAGE_SIZE + 1);

  const hasMore = rows.length > CLUB_PAGE_SIZE;
  const page = rows.slice(0, CLUB_PAGE_SIZE);
  const posts = await hydratePosts(viewerId, page);

  return {
    posts: page.map((row, index) =>
      toDiscoveryPost(row, posts[index]!, scope === "following"),
    ),
    hasMore,
  };
}

export async function getOlderFollowedPosts(before: string) {
  const viewer = await requireDashboardViewer();
  const cursor = new Date(before);
  if (Number.isNaN(cursor.getTime())) {
    return { ok: false as const, error: "Não foi possível carregar mais postagens." };
  }
  const timeline = await listFollowedClubPosts(viewer.userId, cursor);
  return { ok: true as const, posts: timeline.posts, hasMore: timeline.hasMore };
}

export async function getOlderDiscoveryPosts(before: string) {
  const viewer = await requireDashboardViewer();
  const cursor = new Date(before);
  if (Number.isNaN(cursor.getTime())) {
    return { ok: false as const, error: "Não foi possível carregar mais postagens." };
  }
  const timeline = await listDiscoveryClubPosts(viewer.userId, cursor);
  return { ok: true as const, posts: timeline.posts, hasMore: timeline.hasMore };
}

export async function getOlderClubPosts(authorId: string, before: string) {
  const viewer = await requireDashboardViewer();
  if (!isUserId(authorId)) {
    return { ok: false as const, error: "Clube inválido." };
  }
  const cursor = new Date(before);
  if (Number.isNaN(cursor.getTime())) {
    return { ok: false as const, error: "Não foi possível carregar mais postagens." };
  }
  const timeline = await loadTimeline(viewer.userId, authorId, cursor);
  return { ok: true as const, posts: timeline.posts, hasMore: timeline.hasMore };
}

export async function getClubBannerRecord(authorId: string) {
  if (!isUserId(authorId)) return null;
  const [row] = await db
    .select({
      bytes: authorClubCovers.bytes,
      mime: authorClubCovers.mime,
      updatedAt: authorClubCovers.updatedAt,
    })
    .from(authorClubCovers)
    .where(eq(authorClubCovers.userId, authorId))
    .limit(1);
  return row ?? null;
}

export async function getClubCoverRecord(postId: string) {
  if (!isUserId(postId)) return null;
  const [row] = await db
    .select({
      bytes: clubPostCovers.bytes,
      mime: clubPostCovers.mime,
      updatedAt: clubPostCovers.updatedAt,
    })
    .from(clubPostCovers)
    .where(eq(clubPostCovers.postId, postId))
    .limit(1);
  return row ?? null;
}

async function ownedClubSubscription(userId: string) {
  if (await getSubscriberAuthors(userId)) return null;
  return { ok: false as const, error: SUBSCRIBER_AUTHOR_DENIED };
}

export async function createOwnedClub(name: string) {
  const viewer = await requireAuthorWorkspace();
  const subscription = await ownedClubSubscription(viewer.userId);
  if (subscription) return subscription;
  const normalized = normalizeClubName(name);
  if (normalized.length < 2) {
    return { ok: false as const, error: "Dê um nome ao clube." };
  }
  const existing = await loadClub(viewer.userId);
  if (existing) {
    return { ok: false as const, error: "Você já tem um clube." };
  }

  await db.insert(authorClubs).values({
    userId: viewer.userId,
    name: normalized,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return { ok: true as const, name: normalized };
}

export async function updateOwnedClubCover(
  caption: string,
  cover: { type: "keep" } | { type: "remove" } | { type: "replace"; dataUrl: string },
) {
  const viewer = await requireAuthorWorkspace();
  const subscription = await ownedClubSubscription(viewer.userId);
  if (subscription) return subscription;
  const club = await loadClub(viewer.userId);
  if (!club) {
    return { ok: false as const, error: "Crie o clube antes de escolher a capa." };
  }

  const legend = normalizeClubCaption(caption);
  const lengthError = clubCaptionLengthError(legend);
  if (lengthError) {
    return { ok: false as const, error: lengthError };
  }

  const now = new Date();
  let hasCover = club.hasCover;
  let coverUpdatedAt = club.coverUpdatedAt;

  if (cover.type === "replace") {
    const stored = await saveClubBanner(viewer.userId, cover.dataUrl);
    if (!stored.ok) return stored;
    hasCover = true;
    coverUpdatedAt = stored.updatedAt;
  } else if (cover.type === "remove") {
    await db.delete(authorClubCovers).where(eq(authorClubCovers.userId, viewer.userId));
    hasCover = false;
    coverUpdatedAt = null;
  } else if (!hasCover) {
    return { ok: false as const, error: "Escolha uma imagem de capa." };
  }

  const nextCaption = hasCover ? legend : "";
  await db
    .update(authorClubs)
    .set({ caption: nextCaption, hasCover, updatedAt: now })
    .where(eq(authorClubs.userId, viewer.userId));

  return {
    ok: true as const,
    caption: nextCaption,
    hasCover,
    coverUpdatedAt: coverUpdatedAt?.toISOString() ?? null,
  };
}

export async function renameOwnedClub(name: string) {
  const viewer = await requireAuthorWorkspace();
  const subscription = await ownedClubSubscription(viewer.userId);
  if (subscription) return subscription;
  const normalized = normalizeClubName(name);
  if (normalized.length < 2) {
    return { ok: false as const, error: "Dê um nome ao clube." };
  }
  const existing = await loadClub(viewer.userId);
  if (!existing) {
    return { ok: false as const, error: "Crie o clube antes de renomeá-lo." };
  }

  await db
    .update(authorClubs)
    .set({ name: normalized, updatedAt: new Date() })
    .where(eq(authorClubs.userId, viewer.userId));

  return { ok: true as const, name: normalized };
}

export async function createOwnedClubPost(body: string, coverDataUrl: string | null) {
  const viewer = await requireAuthorWorkspace();
  const subscription = await ownedClubSubscription(viewer.userId);
  if (subscription) return subscription;
  const text = normalizeClubPost(body);
  const lengthError = clubPostLengthError(text);
  if (lengthError) {
    return { ok: false as const, error: lengthError };
  }
  const club = await loadClub(viewer.userId);
  if (!club) {
    return { ok: false as const, error: "Crie o clube antes de publicar." };
  }

  const id = crypto.randomUUID();
  const now = new Date();
  await db.insert(clubPosts).values({
    id,
    authorId: viewer.userId,
    body: text,
    hasCover: false,
    createdAt: now,
    updatedAt: now,
  });

  if (coverDataUrl) {
    const stored = await saveCover(id, coverDataUrl);
    if (!stored.ok) {
      await db.delete(clubPosts).where(eq(clubPosts.id, id));
      return stored;
    }
  }

  const post: ClubPostView = {
    id,
    body: text,
    hasCover: Boolean(coverDataUrl),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    likeCount: 0,
    shareCount: 0,
    likedByViewer: false,
    comments: [],
  };
  return { ok: true as const, post };
}

export async function updateOwnedClubPost(
  postId: string,
  body: string,
  cover: { type: "keep" } | { type: "remove" } | { type: "replace"; dataUrl: string },
) {
  const viewer = await requireAuthorWorkspace();
  const subscription = await ownedClubSubscription(viewer.userId);
  if (subscription) return subscription;
  const text = normalizeClubPost(body);
  const lengthError = clubPostLengthError(text);
  if (lengthError) {
    return { ok: false as const, error: lengthError };
  }
  const post = await loadOwnedPost(postId, viewer.userId);
  if (!post) {
    return { ok: false as const, error: "Esta postagem não está mais disponível." };
  }

  if (cover.type === "replace") {
    const stored = await saveCover(postId, cover.dataUrl);
    if (!stored.ok) return stored;
  } else if (cover.type === "remove") {
    await db.delete(clubPostCovers).where(eq(clubPostCovers.postId, postId));
  }

  const now = new Date();
  await db
    .update(clubPosts)
    .set({
      body: text,
      hasCover: cover.type === "remove" ? false : cover.type === "replace" ? true : post.hasCover,
      updatedAt: now,
    })
    .where(eq(clubPosts.id, postId));

  return {
    ok: true as const,
    body: text,
    hasCover: cover.type === "remove" ? false : cover.type === "replace" ? true : post.hasCover,
    updatedAt: now.toISOString(),
  };
}

export async function deleteOwnedClubPost(postId: string) {
  const viewer = await requireAuthorWorkspace();
  const subscription = await ownedClubSubscription(viewer.userId);
  if (subscription) return subscription;
  const post = await loadOwnedPost(postId, viewer.userId);
  if (!post) {
    return { ok: false as const, error: "Esta postagem não está mais disponível." };
  }
  await db.delete(clubPosts).where(eq(clubPosts.id, postId));
  return { ok: true as const };
}

export async function setClubFollowing(authorId: string, follow: boolean) {
  const viewer = await requireDashboardViewer();
  if (!isUserId(authorId)) {
    return { ok: false as const, error: "Clube inválido." };
  }
  if (viewer.userId === authorId) {
    return { ok: false as const, error: "O clube já é seu." };
  }
  const club = await loadClub(authorId);
  if (!club) {
    return { ok: false as const, error: "Este clube ainda não existe." };
  }

  if (follow) {
    await db
      .insert(clubFollows)
      .values({
        userId: viewer.userId,
        authorId,
        createdAt: new Date(),
      })
      .onConflictDoNothing();
  } else {
    await db
      .delete(clubFollows)
      .where(
        and(eq(clubFollows.userId, viewer.userId), eq(clubFollows.authorId, authorId)),
      );
  }

  return { ok: true as const, following: follow, followerCount: await countFollowers(authorId) };
}

export async function addClubComment(postId: string, body: string, parentId: string | null) {
  const viewer = await requireDashboardViewer();
  const text = normalizeClubComment(body);
  if (!isUserId(postId) || text.length < 1) {
    return { ok: false as const, error: "Escreva um comentário." };
  }

  const post = await loadPostAuthor(postId);
  if (!post) {
    return { ok: false as const, error: "Esta postagem não está mais disponível." };
  }

  if (parentId) {
    if (viewer.userId !== post.authorId) {
      return { ok: false as const, error: "Só o autor pode responder um comentário." };
    }
    const subscription = await ownedClubSubscription(viewer.userId);
    if (subscription) return subscription;
    const parent = await loadComment(parentId);
    if (!parent || parent.postId !== postId || parent.parentId) {
      return { ok: false as const, error: "Não foi possível responder este comentário." };
    }
  } else if (viewer.userId === post.authorId) {
    return { ok: false as const, error: "Responda um comentário para entrar na conversa." };
  } else if (!(await isFollowing(viewer.userId, post.authorId))) {
    return { ok: false as const, error: "Siga o clube para comentar." };
  }

  const now = new Date();
  const [created] = await db
    .insert(clubComments)
    .values({
      postId,
      userId: viewer.userId,
      parentId,
      body: text,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: clubComments.id });

  if (!created) {
    return { ok: false as const, error: "Não foi possível comentar." };
  }

  const person = await loadPerson(viewer.userId);
  return {
    ok: true as const,
    comment: {
      id: created.id,
      postId,
      userId: viewer.userId,
      authorName: person?.name ?? "Leitor",
      authorImage: person?.image ?? null,
      isAuthor: viewer.preferences.primaryRole === "author",
      body: text,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      likedByAuthor: false,
      replies: [],
    },
  };
}

export async function updateOwnedClubComment(commentId: string, body: string) {
  const viewer = await requireDashboardViewer();
  const text = normalizeClubComment(body);
  if (!isUserId(commentId) || text.length < 1) {
    return { ok: false as const, error: "Escreva um comentário." };
  }
  const comment = await loadComment(commentId);
  if (!comment || comment.userId !== viewer.userId) {
    return { ok: false as const, error: "Você só pode editar o próprio comentário." };
  }

  const now = new Date();
  await db
    .update(clubComments)
    .set({ body: text, updatedAt: now })
    .where(eq(clubComments.id, commentId));

  return { ok: true as const, body: text, updatedAt: now.toISOString() };
}

export async function deleteOwnedClubComment(commentId: string) {
  const viewer = await requireDashboardViewer();
  if (!isUserId(commentId)) {
    return { ok: false as const, error: "Comentário inválido." };
  }
  const comment = await loadComment(commentId);
  if (!comment || comment.userId !== viewer.userId) {
    return { ok: false as const, error: "Você só pode apagar o próprio comentário." };
  }
  await db.delete(clubComments).where(eq(clubComments.id, commentId));
  return { ok: true as const };
}

export async function setClubCommentAuthorLike(commentId: string, liked: boolean) {
  const viewer = await requireAuthorWorkspace();
  const subscription = await ownedClubSubscription(viewer.userId);
  if (subscription) return subscription;
  if (!isUserId(commentId)) {
    return { ok: false as const, error: "Comentário inválido." };
  }
  const comment = await loadComment(commentId);
  if (!comment) {
    return { ok: false as const, error: "Este comentário não está mais disponível." };
  }
  const post = await loadPostAuthor(comment.postId);
  if (!post || post.authorId !== viewer.userId) {
    return { ok: false as const, error: "Só o autor pode curtir um comentário." };
  }
  if (comment.userId === viewer.userId) {
    return { ok: false as const, error: "A curtida do autor é para o comentário de um leitor." };
  }

  if (liked) {
    await db
      .insert(clubCommentLikes)
      .values({
        commentId,
        authorId: viewer.userId,
        createdAt: new Date(),
      })
      .onConflictDoUpdate({
        target: clubCommentLikes.commentId,
        set: { authorId: viewer.userId, createdAt: new Date() },
      });
  } else {
    await db.delete(clubCommentLikes).where(eq(clubCommentLikes.commentId, commentId));
  }

  return { ok: true as const, liked };
}

export async function setClubPostLike(postId: string, liked: boolean) {
  const viewer = await requireDashboardViewer();
  if (!isUserId(postId)) {
    return { ok: false as const, error: "Postagem inválida." };
  }
  const post = await loadPostAuthor(postId);
  if (!post) {
    return { ok: false as const, error: "Esta postagem não está mais disponível." };
  }

  if (liked) {
    await db
      .insert(clubPostLikes)
      .values({
        userId: viewer.userId,
        postId,
        createdAt: new Date(),
      })
      .onConflictDoNothing();
  } else {
    await db
      .delete(clubPostLikes)
      .where(and(eq(clubPostLikes.userId, viewer.userId), eq(clubPostLikes.postId, postId)));
  }

  const likeCount = await countPostLikes(postId);
  return { ok: true as const, liked, likeCount };
}

export async function recordClubPostShare(postId: string) {
  const viewer = await requireDashboardViewer();
  if (!isUserId(postId)) {
    return { ok: false as const, error: "Postagem inválida." };
  }
  const post = await loadPostAuthor(postId);
  if (!post) {
    return { ok: false as const, error: "Esta postagem não está mais disponível." };
  }

  await db.insert(clubPostShares).values({
    userId: viewer.userId,
    postId,
    createdAt: new Date(),
  });

  return {
    ok: true as const,
    authorId: post.authorId,
    shareCount: await countPostShares(postId),
  };
}

const PROFILE_FOLDS = "áàâãäéèêëíìîïóòôõöúùûüçñ";
const PROFILE_ASCII = "aaaaaeeeeiiiiooooouuuucn";

function foldProfileQuery(value: string) {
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
  return sql`translate(lower(coalesce(${column}, '')), ${PROFILE_FOLDS}, ${PROFILE_ASCII})`;
}

function toDiscoveryPost(
  row: {
    authorId: string;
    clubName: string;
    authorName: string | null;
    image: string | null;
    avatarUpdatedAt: Date | null;
  },
  post: ClubPostView,
  following: boolean,
): DiscoveryClubPost {
  return {
    authorId: row.authorId,
    authorName: row.authorName?.trim() || "Autor",
    authorImage: row.avatarUpdatedAt
      ? avatarSrc(row.authorId, row.avatarUpdatedAt)
      : row.image,
    clubName: row.clubName,
    following,
    post,
  };
}

async function loadTimeline(viewerId: string, authorId: string, before: Date | null) {
  const filters = [eq(clubPosts.authorId, authorId)];
  if (before) filters.push(lt(clubPosts.createdAt, before));

  const rows = await db
    .select({
      id: clubPosts.id,
      body: clubPosts.body,
      hasCover: clubPosts.hasCover,
      createdAt: clubPosts.createdAt,
      updatedAt: clubPosts.updatedAt,
    })
    .from(clubPosts)
    .where(and(...filters))
    .orderBy(desc(clubPosts.createdAt))
    .limit(CLUB_PAGE_SIZE + 1);

  const hasMore = rows.length > CLUB_PAGE_SIZE;
  const page = rows.slice(0, CLUB_PAGE_SIZE);
  return { posts: await hydratePosts(viewerId, page), hasMore };
}

async function hydratePosts(
  viewerId: string,
  rows: {
    id: string;
    body: string;
    hasCover: boolean;
    createdAt: Date;
    updatedAt: Date;
  }[],
): Promise<ClubPostView[]> {
  if (rows.length === 0) return [];
  const postIds = rows.map((row) => row.id);

  const [likeCounts, shareCounts, viewerLikes, commentRows, authorLikes] = await db.batch([
    db
      .select({
        postId: clubPostLikes.postId,
        count: sql<number>`count(*)::int`,
      })
      .from(clubPostLikes)
      .where(inArray(clubPostLikes.postId, postIds))
      .groupBy(clubPostLikes.postId),
    db
      .select({
        postId: clubPostShares.postId,
        count: sql<number>`count(*)::int`,
      })
      .from(clubPostShares)
      .where(inArray(clubPostShares.postId, postIds))
      .groupBy(clubPostShares.postId),
    db
      .select({ postId: clubPostLikes.postId })
      .from(clubPostLikes)
      .where(and(eq(clubPostLikes.userId, viewerId), inArray(clubPostLikes.postId, postIds))),
    db
      .select({
        id: clubComments.id,
        postId: clubComments.postId,
        userId: clubComments.userId,
        parentId: clubComments.parentId,
        body: clubComments.body,
        createdAt: clubComments.createdAt,
        updatedAt: clubComments.updatedAt,
        name: users.name,
        image: users.image,
        avatarUpdatedAt: userAvatars.updatedAt,
        primaryRole: userPreferences.primaryRole,
      })
      .from(clubComments)
      .innerJoin(users, eq(users.id, clubComments.userId))
      .leftJoin(userAvatars, eq(userAvatars.userId, clubComments.userId))
      .leftJoin(userPreferences, eq(userPreferences.userId, clubComments.userId))
      .where(inArray(clubComments.postId, postIds))
      .orderBy(asc(clubComments.createdAt)),
    db
      .select({ commentId: clubCommentLikes.commentId })
      .from(clubCommentLikes)
      .innerJoin(clubComments, eq(clubComments.id, clubCommentLikes.commentId))
      .where(inArray(clubComments.postId, postIds)),
  ]);

  const likes = new Map(likeCounts.map((row) => [row.postId, Number(row.count)]));
  const shares = new Map(shareCounts.map((row) => [row.postId, Number(row.count)]));
  const liked = new Set(viewerLikes.map((row) => row.postId));
  const authorLiked = new Set(authorLikes.map((row) => row.commentId));
  const commentsByPost = new Map<string, ClubCommentView[]>();

  for (const postId of postIds) commentsByPost.set(postId, []);

  const roots = new Map<string, ClubCommentView>();
  const looseReplies: typeof commentRows = [];

  for (const row of commentRows) {
    if (row.parentId) {
      looseReplies.push(row);
      continue;
    }
    const comment: ClubCommentView = {
      id: row.id,
      postId: row.postId,
      userId: row.userId,
      authorName: row.name?.trim() || (row.primaryRole === "author" ? "Autor" : "Leitor"),
      authorImage: row.avatarUpdatedAt
        ? avatarSrc(row.userId, row.avatarUpdatedAt)
        : row.image,
      isAuthor: row.primaryRole === "author",
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      likedByAuthor: authorLiked.has(row.id),
      replies: [],
    };
    roots.set(row.id, comment);
    commentsByPost.get(row.postId)?.push(comment);
  }

  for (const row of looseReplies) {
    const parent = roots.get(row.parentId ?? "");
    if (!parent || parent.postId !== row.postId) continue;
    parent.replies.push({
      id: row.id,
      postId: row.postId,
      userId: row.userId,
      authorName: row.name?.trim() || (row.primaryRole === "author" ? "Autor" : "Leitor"),
      authorImage: row.avatarUpdatedAt
        ? avatarSrc(row.userId, row.avatarUpdatedAt)
        : row.image,
      isAuthor: row.primaryRole === "author",
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    });
  }

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    hasCover: row.hasCover,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    likeCount: likes.get(row.id) ?? 0,
    shareCount: shares.get(row.id) ?? 0,
    likedByViewer: liked.has(row.id),
    comments: commentsByPost.get(row.id) ?? [],
  }));
}

async function saveCover(postId: string, dataUrl: string): Promise<{ ok: true } | ClubFailure> {
  if (
    !dataUrl.startsWith("data:image/") ||
    dataUrl.startsWith("data:image/svg") ||
    dataUrl.length > CLUB_COVER_DATA_URL_MAX
  ) {
    return { ok: false, error: "Escolha uma imagem menor para a capa." };
  }

  const { optimizeRasterImageDataUrl, rasterDataUrlBytes } = await import(
    "@/lib/author-site/optimize-site-images"
  );
  const optimized = await optimizeRasterImageDataUrl(dataUrl, "cover");
  const parsed = rasterDataUrlBytes(optimized);
  if (
    !parsed ||
    (parsed.mime !== SITE_IMAGE_MIME_WEBP && parsed.mime !== SITE_IMAGE_MIME_JPEG) ||
    parsed.bytes.byteLength > SITE_IMAGE_PRESETS.cover.maxBytes
  ) {
    return { ok: false, error: "Não foi possível otimizar a capa." };
  }

  const now = new Date();
  await db
    .insert(clubPostCovers)
    .values({
      postId,
      bytes: parsed.bytes,
      mime: parsed.mime,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: clubPostCovers.postId,
      set: {
        bytes: parsed.bytes,
        mime: parsed.mime,
        updatedAt: now,
      },
    });
  await db
    .update(clubPosts)
    .set({ hasCover: true, updatedAt: now })
    .where(eq(clubPosts.id, postId));

  return { ok: true };
}

export const getClubTitle = cache(async (authorId: string) => {
  if (!isUserId(authorId)) return null;
  const club = await loadClub(authorId);
  return club?.name ?? null;
});

async function saveClubBanner(
  userId: string,
  dataUrl: string,
): Promise<{ ok: true; updatedAt: Date } | ClubFailure> {
  if (
    !dataUrl.startsWith("data:image/") ||
    dataUrl.startsWith("data:image/svg") ||
    dataUrl.length > CLUB_COVER_DATA_URL_MAX
  ) {
    return { ok: false, error: "Escolha uma imagem menor para a capa." };
  }

  const { optimizeRasterImageDataUrl, rasterDataUrlBytes } = await import(
    "@/lib/author-site/optimize-site-images"
  );
  const optimized = await optimizeRasterImageDataUrl(dataUrl, "cover");
  const parsed = rasterDataUrlBytes(optimized);
  if (
    !parsed ||
    (parsed.mime !== SITE_IMAGE_MIME_WEBP && parsed.mime !== SITE_IMAGE_MIME_JPEG) ||
    parsed.bytes.byteLength > SITE_IMAGE_PRESETS.cover.maxBytes
  ) {
    return { ok: false, error: "Não foi possível otimizar a capa." };
  }

  const now = new Date();
  await db
    .insert(authorClubCovers)
    .values({
      userId,
      bytes: parsed.bytes,
      mime: parsed.mime,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: authorClubCovers.userId,
      set: {
        bytes: parsed.bytes,
        mime: parsed.mime,
        updatedAt: now,
      },
    });

  return { ok: true, updatedAt: now };
}

async function loadClub(authorId: string) {
  const [row] = await db
    .select({
      name: authorClubs.name,
      caption: authorClubs.caption,
      hasCover: authorClubs.hasCover,
      coverUpdatedAt: authorClubCovers.updatedAt,
    })
    .from(authorClubs)
    .leftJoin(authorClubCovers, eq(authorClubCovers.userId, authorClubs.userId))
    .where(eq(authorClubs.userId, authorId))
    .limit(1);
  return row ?? null;
}

async function loadPerson(userId: string) {
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
    })
    .from(users)
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return null;
  return {
    id: row.id,
    name: row.name?.trim() || "Autor",
    image: row.avatarUpdatedAt ? avatarSrc(row.id, row.avatarUpdatedAt) : row.image,
  };
}

async function loadOwnedPost(postId: string, authorId: string) {
  if (!isUserId(postId)) return null;
  const [row] = await db
    .select({ id: clubPosts.id, hasCover: clubPosts.hasCover })
    .from(clubPosts)
    .where(and(eq(clubPosts.id, postId), eq(clubPosts.authorId, authorId)))
    .limit(1);
  return row ?? null;
}

async function loadPostAuthor(postId: string) {
  const [row] = await db
    .select({ id: clubPosts.id, authorId: clubPosts.authorId })
    .from(clubPosts)
    .where(eq(clubPosts.id, postId))
    .limit(1);
  return row ?? null;
}

async function loadComment(commentId: string) {
  if (!isUserId(commentId)) return null;
  const [row] = await db
    .select({
      id: clubComments.id,
      postId: clubComments.postId,
      userId: clubComments.userId,
      parentId: clubComments.parentId,
    })
    .from(clubComments)
    .where(eq(clubComments.id, commentId))
    .limit(1);
  return row ?? null;
}

async function isFollowing(userId: string, authorId: string) {
  if (userId === authorId) return false;
  const [row] = await db
    .select({ userId: clubFollows.userId })
    .from(clubFollows)
    .where(and(eq(clubFollows.userId, userId), eq(clubFollows.authorId, authorId)))
    .limit(1);
  return Boolean(row);
}

async function countFollowers(authorId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(clubFollows)
    .where(eq(clubFollows.authorId, authorId));
  return Number(row?.count ?? 0);
}

async function countPostLikes(postId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(clubPostLikes)
    .where(eq(clubPostLikes.postId, postId));
  return Number(row?.count ?? 0);
}

async function countPostShares(postId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(clubPostShares)
    .where(eq(clubPostShares.postId, postId));
  return Number(row?.count ?? 0);
}

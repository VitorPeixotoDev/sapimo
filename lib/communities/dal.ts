import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { avatarSrc } from "@/lib/avatar/constants";
import { canEditPost, canModerate } from "@/lib/communities/access";
import {
  categoryIdFromLabel,
  categoryLabelError,
  categoryLabelKey,
  COMMUNITY_CATEGORIES,
  CUSTOM_CATEGORY_GROUP,
  CUSTOM_CATEGORY_SORT,
  normalizeCategoryLabel,
} from "@/lib/communities/categories";
import { parseReplyGif } from "@/lib/communities/gif";
import { prepareCommunityImage } from "@/lib/communities/images";
import {
  COMMUNITY_CATEGORY_MAX,
  COMMUNITY_CATEGORY_MIN,
  COMMUNITY_CREATE_LIMIT,
  COMMUNITY_LIST_LIMIT,
  isCommunityId,
  isCommunitySlug,
  MEMBER_LIST_LIMIT,
  REPLY_LIST_LIMIT,
  RESERVED_COMMUNITY_SLUGS,
  TOPIC_LIST_LIMIT,
} from "@/lib/communities/limits";
import { communityAvatarSrc, communityCoverSrc, communityHref } from "@/lib/communities/paths";
import {
  communityDescriptionError,
  communityNameError,
  likeContains,
  normalizeCommunityDescription,
  normalizeCommunityName,
  normalizeReplyContent,
  normalizeTopicContent,
  normalizeTopicTitle,
  replyContentError,
  slugifyCommunityName,
  topicContentError,
  topicTitleError,
  withSlugSuffix,
} from "@/lib/communities/text";
import type {
  CommunityCard,
  CommunityCategoryInput,
  CommunityCategoryRef,
  CommunityDetail,
  CommunityExploreFilter,
  CommunityMemberView,
  CommunityPerson,
  CommunityReplyView,
  CommunityResult,
  CommunityTopicDetail,
  CommunityTopicItem,
  ImageChange,
  OwnedCommunity,
} from "@/lib/communities/types";
import { loadCommunityNoticeIndex } from "@/lib/communities/notices";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { db } from "@/src/db";
import {
  communities,
  communityAvatars,
  communityCategories,
  communityCategoryLinks,
  communityCovers,
  communityMembers,
  communityReplies,
  communityReplyGifs,
  communityReplyLikes,
  communityTopics,
  userAvatars,
  users,
} from "@/src/db/schema";

type PreparedImage = { bytes: Uint8Array; mime: string };

export async function getCommunityTitle(slug: string) {
  const row = await findBySlug(slug);
  return row?.name ?? null;
}

export async function getTopicTitle(slug: string, topicId: string) {
  if (!isCommunitySlug(slug) || !isCommunityId(topicId)) return null;
  const [row] = await db
    .select({ title: communityTopics.title })
    .from(communityTopics)
    .innerJoin(communities, eq(communities.id, communityTopics.communityId))
    .where(and(eq(communities.slug, slug), eq(communityTopics.id, topicId)))
    .limit(1);
  return row?.title ?? null;
}

export async function listCommunities(
  viewerId: string,
  query: string,
  filter: CommunityExploreFilter,
) {
  const term = query.replace(/\s+/g, " ").trim().slice(0, 80);
  const filters = [];
  if (term) {
    const pattern = likeContains(term);
    filters.push(or(ilike(communities.name, pattern), ilike(communities.description, pattern)));
  }

  if (filter === "minhas") {
    filters.push(sql`exists (
      select 1 from "communityMembers"
      where "communityMembers"."communityId" = ${communities.id}
        and "communityMembers"."userId" = ${viewerId}
    )`);
  }

  const rows = await db
    .select({
      id: communities.id,
      name: communities.name,
      slug: communities.slug,
      description: communities.description,
      coverImage: communities.coverImage,
      avatarImage: communities.avatarImage,
      memberCount: memberCountSql(),
    })
    .from(communities)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(communities.createdAt))
    .limit(COMMUNITY_LIST_LIMIT);

  const [categoryMap, notices] = await Promise.all([
    categoriesByCommunity(rows.map((row) => row.id)),
    loadCommunityNoticeIndex(viewerId),
  ]);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    coverImage: row.coverImage,
    avatarImage: row.avatarImage,
    memberCount: Number(row.memberCount ?? 0),
    noticeCount: notices.byCommunity.get(row.id) ?? 0,
    categories: categoryMap.get(row.id) ?? [],
  })) satisfies CommunityCard[];
}

export async function getCommunity(slug: string, viewerId: string) {
  return loadCommunity(slug, viewerId);
}

export async function getCommunityPage(slug: string, viewerId: string) {
  const core = await findCommunityCore(slug, viewerId);
  if (!core) return null;

  const [categories, topicPage, members] = await Promise.all([
    categoriesForCommunity(core.id),
    listTopics(core.id, viewerId),
    listMembers(core.id),
  ]);

  return {
    community: toCommunityDetail(core, categories),
    topics: topicPage.topics,
    hasMoreTopics: topicPage.hasMoreTopics,
    members,
  };
}

export async function getTopicPage(slug: string, topicId: string, viewerId: string) {
  if (!isCommunitySlug(slug) || !isCommunityId(topicId)) return null;

  const core = await findCommunityCore(slug, viewerId);
  if (!core) return null;

  const [categories, topic, replies] = await Promise.all([
    categoriesForCommunity(core.id),
    loadTopic(topicId, core.id),
    listReplies(topicId, viewerId),
  ]);
  if (!topic) return null;

  return { community: toCommunityDetail(core, categories), topic, replies };
}

export async function getCommunityCover(communityId: string) {
  if (!isCommunityId(communityId)) return null;
  const [row] = await db
    .select({
      bytes: communityCovers.bytes,
      mime: communityCovers.mime,
      updatedAt: communityCovers.updatedAt,
    })
    .from(communityCovers)
    .where(eq(communityCovers.communityId, communityId))
    .limit(1);
  return row ?? null;
}

export async function getReplyGif(replyId: string) {
  if (!isCommunityId(replyId)) return null;
  const [row] = await db
    .select({
      bytes: communityReplyGifs.bytes,
      mime: communityReplyGifs.mime,
      updatedAt: communityReplyGifs.updatedAt,
    })
    .from(communityReplyGifs)
    .where(eq(communityReplyGifs.replyId, replyId))
    .limit(1);
  return row ?? null;
}

export async function getCommunityAvatar(communityId: string) {
  if (!isCommunityId(communityId)) return null;
  const [row] = await db
    .select({
      bytes: communityAvatars.bytes,
      mime: communityAvatars.mime,
      updatedAt: communityAvatars.updatedAt,
    })
    .from(communityAvatars)
    .where(eq(communityAvatars.communityId, communityId))
    .limit(1);
  return row ?? null;
}

export async function countCreatedCommunities(userId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communities)
    .where(eq(communities.creatorId, userId));
  return Number(row?.count ?? 0);
}

export async function listOwnedCommunities(userId: string): Promise<OwnedCommunity[]> {
  const rows = await db
    .select({
      id: communities.id,
      name: communities.name,
      slug: communities.slug,
      description: communities.description,
      coverImage: communities.coverImage,
      avatarImage: communities.avatarImage,
      memberCount: memberCountSql(),
    })
    .from(communities)
    .where(eq(communities.creatorId, userId))
    .orderBy(desc(communities.createdAt));

  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const [categoryMap, topicCounts, notices] = await Promise.all([
    categoriesByCommunity(ids),
    topicCountsByCommunity(ids),
    loadCommunityNoticeIndex(userId),
  ]);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    coverImage: row.coverImage,
    avatarImage: row.avatarImage,
    memberCount: Number(row.memberCount ?? 0),
    noticeCount: notices.byCommunity.get(row.id) ?? 0,
    topicCount: topicCounts.get(row.id) ?? 0,
    categories: categoryMap.get(row.id) ?? [],
  }));
}

export async function searchCommunityCategories(query: string) {
  await requireDashboardViewer();
  await ensureBaseCategories();
  const term = query.replace(/\s+/g, " ").trim().slice(0, 60);
  const rows = await db
    .select({
      id: communityCategories.id,
      label: communityCategories.label,
      group: communityCategories.group,
    })
    .from(communityCategories)
    .where(
      term
        ? or(
            ilike(communityCategories.label, likeContains(term)),
            ilike(communityCategories.labelKey, likeContains(categoryLabelKey(term))),
          )
        : undefined,
    )
    .orderBy(
      ...(term
        ? [asc(communityCategories.label)]
        : [asc(communityCategories.sort), asc(communityCategories.label)]),
    )
    .limit(12);

  return { ok: true as const, categories: rows };
}

export async function createCommunity(input: {
  name: string;
  description: string;
  coverDataUrl: string | null;
  avatarDataUrl: string | null;
  categories: CommunityCategoryInput[];
}): Promise<CommunityResult<{ href: string; slug: string }>> {
  const viewer = await requireDashboardViewer();
  const limitReached = await communityCreateLimitError(viewer.userId);
  if (limitReached) return { ok: false, error: limitReached };

  const name = normalizeCommunityName(input.name);
  const description = normalizeCommunityDescription(input.description);
  const nameError = communityNameError(name);
  if (nameError) return { ok: false, error: nameError };
  const descriptionError = communityDescriptionError(description);
  if (descriptionError) return { ok: false, error: descriptionError };

  const categoryError = categoryCountError(input.categories);
  if (categoryError) return { ok: false, error: categoryError };

  const cover = await prepareOptionalImage(input.coverDataUrl, "cover");
  if (!cover.ok) return cover;
  const avatar = await prepareOptionalImage(input.avatarDataUrl, "avatar");
  if (!avatar.ok) return avatar;

  const limitStillReached = await communityCreateLimitError(viewer.userId);
  if (limitStillReached) return { ok: false, error: limitStillReached };

  const id = crypto.randomUUID();
  const now = new Date();
  const slug = await allocateSlug(name);

  await db.insert(communities).values({
    id,
    name,
    slug,
    description,
    creatorId: viewer.userId,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await db.insert(communityMembers).values({
      communityId: id,
      userId: viewer.userId,
      role: "owner",
      joinedAt: now,
    });
  } catch (error) {
    await db.delete(communities).where(eq(communities.id, id));
    throw error;
  }

  if (cover.image) await writeImage(id, "cover", cover.image, now);
  if (avatar.image) await writeImage(id, "avatar", avatar.image, now);

  const linked = await replaceCommunityCategories(id, input.categories, viewer.userId);
  if (!linked.ok) {
    await db.delete(communities).where(eq(communities.id, id));
    return linked;
  }

  return { ok: true, href: communityHref(slug), slug };
}

export async function updateCommunity(
  slug: string,
  input: {
    name: string;
    description: string;
    cover: ImageChange;
    avatar: ImageChange;
    categories: CommunityCategoryInput[];
  },
): Promise<CommunityResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  const role = await membership(community.id, viewer.userId);
  if (role !== "owner") {
    return { ok: false, error: "Só o criador pode editar a comunidade." };
  }

  const name = normalizeCommunityName(input.name);
  const description = normalizeCommunityDescription(input.description);
  const nameError = communityNameError(name);
  if (nameError) return { ok: false, error: nameError };
  const descriptionError = communityDescriptionError(description);
  if (descriptionError) return { ok: false, error: descriptionError };
  const categoryError = categoryCountError(input.categories);
  if (categoryError) return { ok: false, error: categoryError };

  const cover = await prepareImageChange(input.cover, "cover");
  if (!cover.ok) return cover;
  const avatar = await prepareImageChange(input.avatar, "avatar");
  if (!avatar.ok) return avatar;

  const now = new Date();
  await db
    .update(communities)
    .set({ name, description, updatedAt: now })
    .where(eq(communities.id, community.id));

  await applyImageChange(community.id, "cover", cover.change, now);
  await applyImageChange(community.id, "avatar", avatar.change, now);

  const linked = await replaceCommunityCategories(community.id, input.categories, viewer.userId);
  if (!linked.ok) return linked;

  return { ok: true, slug: community.slug };
}

export async function deleteCommunity(slug: string): Promise<CommunityResult> {
  const viewer = await requireDashboardViewer();
  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  const role = await membership(community.id, viewer.userId);
  if (role !== "owner") {
    return { ok: false, error: "Só o criador pode apagar a comunidade." };
  }

  await db.delete(communities).where(eq(communities.id, community.id));
  return { ok: true };
}

export async function joinCommunity(slug: string): Promise<CommunityResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  const role = await membership(community.id, viewer.userId);
  if (role) return { ok: true, slug: community.slug };

  await db.insert(communityMembers).values({
    communityId: community.id,
    userId: viewer.userId,
    role: "member",
    joinedAt: new Date(),
  });

  return { ok: true, slug: community.slug };
}

export async function leaveCommunity(slug: string): Promise<CommunityResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  const role = await membership(community.id, viewer.userId);
  if (!role) return { ok: true, slug: community.slug };
  if (role === "owner") {
    return { ok: false, error: "O criador permanece na comunidade." };
  }

  await db
    .delete(communityMembers)
    .where(
      and(
        eq(communityMembers.communityId, community.id),
        eq(communityMembers.userId, viewer.userId),
      ),
    );

  return { ok: true, slug: community.slug };
}

export async function setMemberRole(
  slug: string,
  userId: string,
  role: "member" | "moderator",
): Promise<CommunityResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  if (!isCommunityId(userId)) return { ok: false, error: "Membro não encontrado." };
  if (role !== "member" && role !== "moderator") {
    return { ok: false, error: "Escolha um papel válido." };
  }

  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  const viewerRole = await membership(community.id, viewer.userId);
  if (viewerRole !== "owner") {
    return { ok: false, error: "Só o criador pode mudar os papéis." };
  }
  if (userId === viewer.userId) {
    return { ok: false, error: "O criador não muda o próprio papel." };
  }

  const target = await membership(community.id, userId);
  if (!target || target === "owner") {
    return { ok: false, error: "Membro não encontrado." };
  }

  await db
    .update(communityMembers)
    .set({ role })
    .where(
      and(eq(communityMembers.communityId, community.id), eq(communityMembers.userId, userId)),
    );

  return { ok: true, slug: community.slug };
}

export async function removeMember(
  slug: string,
  userId: string,
): Promise<CommunityResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  if (!isCommunityId(userId)) return { ok: false, error: "Membro não encontrado." };

  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  const viewerRole = await membership(community.id, viewer.userId);
  if (viewerRole !== "owner") {
    return { ok: false, error: "Só o criador pode remover membros." };
  }
  if (userId === viewer.userId) {
    return { ok: false, error: "O criador permanece na comunidade." };
  }

  const target = await membership(community.id, userId);
  if (!target || target === "owner") {
    return { ok: false, error: "Membro não encontrado." };
  }

  await db
    .delete(communityMembers)
    .where(
      and(eq(communityMembers.communityId, community.id), eq(communityMembers.userId, userId)),
    );

  return { ok: true, slug: community.slug };
}

export async function createTopic(
  slug: string,
  title: string,
  content: string,
): Promise<CommunityResult<{ slug: string; topicId: string }>> {
  const viewer = await requireDashboardViewer();
  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  const role = await membership(community.id, viewer.userId);
  if (!role) return { ok: false, error: "Entre na comunidade para publicar." };

  const normalizedTitle = normalizeTopicTitle(title);
  const normalizedContent = normalizeTopicContent(content);
  const titleError = topicTitleError(normalizedTitle);
  if (titleError) return { ok: false, error: titleError };
  const contentError = topicContentError(normalizedContent);
  if (contentError) return { ok: false, error: contentError };

  const now = new Date();
  const [row] = await db
    .insert(communityTopics)
    .values({
      communityId: community.id,
      authorId: viewer.userId,
      title: normalizedTitle,
      content: normalizedContent,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: communityTopics.id });

  if (!row) return { ok: false, error: "Não foi possível abrir o tópico." };
  return { ok: true, slug: community.slug, topicId: row.id };
}

export async function updateTopic(
  topicId: string,
  title: string,
  content: string,
): Promise<CommunityResult<{ slug: string; topicId: string }>> {
  const viewer = await requireDashboardViewer();
  const topic = await findTopic(topicId);
  if (!topic) return { ok: false, error: "Tópico não encontrado." };

  const role = await membership(topic.communityId, viewer.userId);
  if (!canEditPost(role, topic.authorId, viewer.userId)) {
    return { ok: false, error: "Você não pode editar este tópico." };
  }

  const normalizedTitle = normalizeTopicTitle(title);
  const normalizedContent = normalizeTopicContent(content);
  const titleError = topicTitleError(normalizedTitle);
  if (titleError) return { ok: false, error: titleError };
  const contentError = topicContentError(normalizedContent);
  if (contentError) return { ok: false, error: contentError };

  await db
    .update(communityTopics)
    .set({
      title: normalizedTitle,
      content: normalizedContent,
      updatedAt: new Date(),
    })
    .where(eq(communityTopics.id, topic.id));

  return { ok: true, slug: topic.slug, topicId: topic.id };
}

export async function deleteTopic(
  topicId: string,
): Promise<CommunityResult<{ slug: string }>> {
  const viewer = await requireDashboardViewer();
  const topic = await findTopic(topicId);
  if (!topic) return { ok: false, error: "Tópico não encontrado." };

  const role = await membership(topic.communityId, viewer.userId);
  if (!canEditPost(role, topic.authorId, viewer.userId)) {
    return { ok: false, error: "Você não pode apagar este tópico." };
  }

  await db.delete(communityTopics).where(eq(communityTopics.id, topic.id));
  return { ok: true, slug: topic.slug };
}

export async function createReply(
  topicId: string,
  content: string,
  parentId: string | null = null,
  gifDataUrl: string | null = null,
): Promise<CommunityResult<{ slug: string; topicId: string }>> {
  const viewer = await requireDashboardViewer();
  const topic = await findTopic(topicId);
  if (!topic) return { ok: false, error: "Tópico não encontrado." };
  if (topic.isLocked) return { ok: false, error: "Este tópico está trancado." };

  const role = await membership(topic.communityId, viewer.userId);
  if (!role) return { ok: false, error: "Entre na comunidade para responder." };

  const parent = parentId?.trim() || null;
  if (parent) {
    if (!isCommunityId(parent)) return { ok: false, error: "Resposta não encontrada." };
    const target = await findReply(parent);
    if (!target || target.topicId !== topic.id) {
      return { ok: false, error: "Resposta não encontrada." };
    }
  }

  const normalized = normalizeReplyContent(content);
  const gif = gifDataUrl ? parseReplyGif(gifDataUrl) : null;
  if (gif && !gif.ok) return gif;
  if (normalized.length < 1 && !gif) {
    return { ok: false, error: "Escreva uma resposta ou escolha um GIF." };
  }
  if (normalized.length >= 1) {
    const contentError = replyContentError(normalized);
    if (contentError) return { ok: false, error: contentError };
  }

  const now = new Date();
  const replyId = crypto.randomUUID();
  await db.insert(communityReplies).values({
    id: replyId,
    topicId: topic.id,
    parentId: parent,
    authorId: viewer.userId,
    content: normalized,
    createdAt: now,
    updatedAt: now,
  });
  if (gif?.ok) {
    try {
      await db.insert(communityReplyGifs).values({
        replyId,
        bytes: gif.bytes,
        mime: gif.mime,
        updatedAt: now,
      });
    } catch {
      await db.delete(communityReplies).where(eq(communityReplies.id, replyId));
      return { ok: false, error: "Não foi possível publicar o GIF." };
    }
  }
  await db
    .update(communityTopics)
    .set({ updatedAt: now })
    .where(eq(communityTopics.id, topic.id));

  return { ok: true, slug: topic.slug, topicId: topic.id };
}

export async function updateReply(
  replyId: string,
  content: string,
): Promise<CommunityResult<{ slug: string; topicId: string }>> {
  const viewer = await requireDashboardViewer();
  const reply = await findReply(replyId);
  if (!reply) return { ok: false, error: "Resposta não encontrada." };

  const role = await membership(reply.communityId, viewer.userId);
  if (!canEditPost(role, reply.authorId, viewer.userId)) {
    return { ok: false, error: "Você não pode editar esta resposta." };
  }

  const normalized = normalizeReplyContent(content);
  const contentError = replyContentError(normalized);
  if (contentError) return { ok: false, error: contentError };

  const now = new Date();
  await db
    .update(communityReplies)
    .set({ content: normalized, updatedAt: now })
    .where(eq(communityReplies.id, reply.id));

  return { ok: true, slug: reply.slug, topicId: reply.topicId };
}

export async function deleteReply(
  replyId: string,
): Promise<CommunityResult<{ slug: string; topicId: string }>> {
  const viewer = await requireDashboardViewer();
  const reply = await findReply(replyId);
  if (!reply) return { ok: false, error: "Resposta não encontrada." };

  const role = await membership(reply.communityId, viewer.userId);
  if (!canEditPost(role, reply.authorId, viewer.userId)) {
    return { ok: false, error: "Você não pode apagar esta resposta." };
  }

  await db.delete(communityReplies).where(eq(communityReplies.id, reply.id));
  return { ok: true, slug: reply.slug, topicId: reply.topicId };
}

export async function toggleReplyLike(
  replyId: string,
): Promise<CommunityResult<{ slug: string; topicId: string; liked: boolean; likeCount: number }>> {
  const viewer = await requireDashboardViewer();
  const reply = await findReply(replyId);
  if (!reply) return { ok: false, error: "Resposta não encontrada." };

  const role = await membership(reply.communityId, viewer.userId);
  if (!role) return { ok: false, error: "Entre na comunidade para curtir." };

  const [existing] = await db
    .select({ replyId: communityReplyLikes.replyId })
    .from(communityReplyLikes)
    .where(
      and(
        eq(communityReplyLikes.replyId, reply.id),
        eq(communityReplyLikes.userId, viewer.userId),
      ),
    )
    .limit(1);

  if (existing) {
    await db
      .delete(communityReplyLikes)
      .where(
        and(
          eq(communityReplyLikes.replyId, reply.id),
          eq(communityReplyLikes.userId, viewer.userId),
        ),
      );
  } else {
    await db
      .insert(communityReplyLikes)
      .values({
        replyId: reply.id,
        userId: viewer.userId,
      })
      .onConflictDoNothing();
  }

  const likeCount = await countReplyLikes(reply.id);
  return {
    ok: true,
    slug: reply.slug,
    topicId: reply.topicId,
    liked: !existing,
    likeCount,
  };
}

export async function togglePinTopic(
  topicId: string,
): Promise<CommunityResult<{ slug: string; topicId: string; isPinned: boolean }>> {
  const viewer = await requireDashboardViewer();
  const topic = await findTopic(topicId);
  if (!topic) return { ok: false, error: "Tópico não encontrado." };

  const role = await membership(topic.communityId, viewer.userId);
  if (!canModerate(role)) {
    return { ok: false, error: "Só moderadores podem fixar tópicos." };
  }

  const isPinned = !topic.isPinned;
  await db
    .update(communityTopics)
    .set({ isPinned })
    .where(eq(communityTopics.id, topic.id));

  return { ok: true, slug: topic.slug, topicId: topic.id, isPinned };
}

export async function toggleLockTopic(
  topicId: string,
): Promise<CommunityResult<{ slug: string; topicId: string; isLocked: boolean }>> {
  const viewer = await requireDashboardViewer();
  const topic = await findTopic(topicId);
  if (!topic) return { ok: false, error: "Tópico não encontrado." };

  const role = await membership(topic.communityId, viewer.userId);
  if (!canModerate(role)) {
    return { ok: false, error: "Só moderadores podem trancar tópicos." };
  }

  const isLocked = !topic.isLocked;
  await db
    .update(communityTopics)
    .set({ isLocked })
    .where(eq(communityTopics.id, topic.id));

  return { ok: true, slug: topic.slug, topicId: topic.id, isLocked };
}

async function loadCommunity(slug: string, viewerId: string): Promise<CommunityDetail | null> {
  const core = await findCommunityCore(slug, viewerId);
  if (!core) return null;
  return toCommunityDetail(core, await categoriesForCommunity(core.id));
}

async function findCommunityCore(slug: string, viewerId: string) {
  if (!isCommunitySlug(slug) || RESERVED_COMMUNITY_SLUGS.has(slug)) return null;
  const [row] = await db
    .select({
      id: communities.id,
      name: communities.name,
      slug: communities.slug,
      description: communities.description,
      coverImage: communities.coverImage,
      avatarImage: communities.avatarImage,
      creatorId: communities.creatorId,
      createdAt: communities.createdAt,
      viewerRole: sql<string | null>`(
        select "communityMembers"."role"
        from "communityMembers"
        where "communityMembers"."communityId" = ${communities.id}
          and "communityMembers"."userId" = ${viewerId}
        limit 1
      )`,
      memberCount: memberCountSql(),
    })
    .from(communities)
    .where(eq(communities.slug, slug))
    .limit(1);
  return row ?? null;
}

function toCommunityDetail(
  row: NonNullable<Awaited<ReturnType<typeof findCommunityCore>>>,
  categories: CommunityCategoryRef[],
): CommunityDetail {
  const viewerRole =
    row.viewerRole === "owner" || row.viewerRole === "moderator" || row.viewerRole === "member"
      ? row.viewerRole
      : null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    coverImage: row.coverImage,
    avatarImage: row.avatarImage,
    creatorId: row.creatorId,
    memberCount: Number(row.memberCount ?? 0),
    viewerRole,
    createdAt: row.createdAt.toISOString(),
    categories,
  };
}

function memberCountSql() {
  return sql<number>`(
    select count(*)::int
    from "communityMembers"
    where "communityMembers"."communityId" = ${communities.id}
  )`;
}

async function findBySlug(slug: string) {
  if (!isCommunitySlug(slug) || RESERVED_COMMUNITY_SLUGS.has(slug)) return null;
  const [row] = await db
    .select({
      id: communities.id,
      name: communities.name,
      slug: communities.slug,
      description: communities.description,
      coverImage: communities.coverImage,
      avatarImage: communities.avatarImage,
      creatorId: communities.creatorId,
      createdAt: communities.createdAt,
    })
    .from(communities)
    .where(eq(communities.slug, slug))
    .limit(1);
  return row ?? null;
}

async function listTopics(communityId: string, viewerId: string) {
  const rows = await db
    .select({
      id: communityTopics.id,
      title: communityTopics.title,
      isPinned: communityTopics.isPinned,
      isLocked: communityTopics.isLocked,
      createdAt: communityTopics.createdAt,
      updatedAt: communityTopics.updatedAt,
      authorId: users.id,
      authorName: users.name,
      authorImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      replyCount: sql<number>`(
        select count(*)::int
        from "communityReplies"
        where "communityReplies"."topicId" = ${communityTopics.id}
      )`,
    })
    .from(communityTopics)
    .innerJoin(users, eq(users.id, communityTopics.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .where(eq(communityTopics.communityId, communityId))
    .orderBy(desc(communityTopics.isPinned), desc(communityTopics.updatedAt))
    .limit(TOPIC_LIST_LIMIT + 1);

  const notices = await loadCommunityNoticeIndex(viewerId);
  const visible = rows.slice(0, TOPIC_LIST_LIMIT);

  return {
    topics: visible.map((row) => ({
      ...toTopicItem(row),
      noticeCount: notices.byTopic.get(row.id) ?? 0,
    })),
    hasMoreTopics: rows.length > TOPIC_LIST_LIMIT,
  };
}

async function listMembers(communityId: string, query = "") {
  const term = query.replace(/\s+/g, " ").trim().slice(0, 80);
  const handle = term.replace(/^@+/, "");
  const filters = [eq(communityMembers.communityId, communityId)];
  if (term) {
    const match = or(
      ilike(users.name, likeContains(term)),
      ilike(users.username, likeContains(handle)),
    );
    if (match) filters.push(match);
  }

  const rows = await db
    .select({
      userId: users.id,
      name: users.name,
      username: users.username,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      role: communityMembers.role,
      joinedAt: communityMembers.joinedAt,
    })
    .from(communityMembers)
    .innerJoin(users, eq(users.id, communityMembers.userId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .where(and(...filters))
    .orderBy(
      sql`case ${communityMembers.role} when 'owner' then 0 when 'moderator' then 1 else 2 end`,
      asc(communityMembers.joinedAt),
    )
    .limit(MEMBER_LIST_LIMIT);

  return rows.map(
    (row): CommunityMemberView => ({
      userId: row.userId,
      name: displayName(row.name),
      username: row.username,
      image: personImage(row.userId, row.image, row.avatarUpdatedAt),
      role: row.role,
      joinedAt: row.joinedAt.toISOString(),
    }),
  );
}

export async function searchCommunityMembers(
  slug: string,
  query: string,
): Promise<CommunityResult<{ members: CommunityMemberView[] }>> {
  await requireDashboardViewer();
  if (!isCommunitySlug(slug)) return { ok: false, error: "Comunidade não encontrada." };

  const community = await findBySlug(slug);
  if (!community) return { ok: false, error: "Comunidade não encontrada." };

  return { ok: true, members: await listMembers(community.id, query) };
}

async function loadTopic(
  topicId: string,
  communityId: string,
): Promise<CommunityTopicDetail | null> {
  const [row] = await db
    .select({
      id: communityTopics.id,
      title: communityTopics.title,
      content: communityTopics.content,
      isPinned: communityTopics.isPinned,
      isLocked: communityTopics.isLocked,
      createdAt: communityTopics.createdAt,
      updatedAt: communityTopics.updatedAt,
      authorId: users.id,
      authorName: users.name,
      authorImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
    })
    .from(communityTopics)
    .innerJoin(users, eq(users.id, communityTopics.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .where(and(eq(communityTopics.id, topicId), eq(communityTopics.communityId, communityId)))
    .limit(1);

  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    isPinned: row.isPinned,
    isLocked: row.isLocked,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    author: toPerson(row.authorId, row.authorName, row.authorImage, row.avatarUpdatedAt),
  };
}

async function listReplies(topicId: string, viewerId: string) {
  const likes = db
    .select({
      replyId: communityReplyLikes.replyId,
      likeCount: sql<number>`count(*)::int`.as("like_count"),
      likedByViewer: sql<boolean>`bool_or(${communityReplyLikes.userId} = ${viewerId})`.as(
        "liked_by_viewer",
      ),
    })
    .from(communityReplyLikes)
    .where(
      sql`${communityReplyLikes.replyId} in (
        select "communityReplies"."id"
        from "communityReplies"
        where "communityReplies"."topicId" = ${topicId}
      )`,
    )
    .groupBy(communityReplyLikes.replyId)
    .as("reply_likes");

  const rows = await db
    .select({
      id: communityReplies.id,
      parentId: communityReplies.parentId,
      content: communityReplies.content,
      gifUpdatedAt: communityReplyGifs.updatedAt,
      createdAt: communityReplies.createdAt,
      updatedAt: communityReplies.updatedAt,
      authorId: users.id,
      authorName: users.name,
      authorImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      likeCount: likes.likeCount,
      likedByViewer: likes.likedByViewer,
    })
    .from(communityReplies)
    .innerJoin(users, eq(users.id, communityReplies.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(communityReplyGifs, eq(communityReplyGifs.replyId, communityReplies.id))
    .leftJoin(likes, eq(likes.replyId, communityReplies.id))
    .where(eq(communityReplies.topicId, topicId))
    .orderBy(asc(communityReplies.createdAt))
    .limit(REPLY_LIST_LIMIT);

  return threadReplies(
    rows.map((row) => ({
      id: row.id,
      parentId: row.parentId,
      content: row.content,
      gifUpdatedAt: row.gifUpdatedAt ? row.gifUpdatedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      likeCount: Number(row.likeCount ?? 0),
      likedByViewer: ["true", "t", "1"].includes(String(row.likedByViewer)),
      author: toPerson(row.authorId, row.authorName, row.authorImage, row.avatarUpdatedAt),
    })),
  );
}

function threadReplies(
  rows: Array<Omit<CommunityReplyView, "replies">>,
): CommunityReplyView[] {
  const nodes = new Map<string, CommunityReplyView>();
  for (const row of rows) nodes.set(row.id, { ...row, replies: [] });

  const roots: CommunityReplyView[] = [];
  for (const row of rows) {
    const node = nodes.get(row.id);
    if (!node) continue;
    const parent = row.parentId ? nodes.get(row.parentId) : undefined;
    if (parent) parent.replies.push(node);
    else roots.push(node);
  }
  return roots;
}

async function countReplyLikes(replyId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communityReplyLikes)
    .where(eq(communityReplyLikes.replyId, replyId));
  return Number(row?.count ?? 0);
}

async function findTopic(topicId: string) {
  if (!isCommunityId(topicId)) return null;
  const [row] = await db
    .select({
      id: communityTopics.id,
      communityId: communityTopics.communityId,
      authorId: communityTopics.authorId,
      isPinned: communityTopics.isPinned,
      isLocked: communityTopics.isLocked,
      slug: communities.slug,
    })
    .from(communityTopics)
    .innerJoin(communities, eq(communities.id, communityTopics.communityId))
    .where(eq(communityTopics.id, topicId))
    .limit(1);
  return row ?? null;
}

async function findReply(replyId: string) {
  if (!isCommunityId(replyId)) return null;
  const [row] = await db
    .select({
      id: communityReplies.id,
      topicId: communityReplies.topicId,
      authorId: communityReplies.authorId,
      communityId: communityTopics.communityId,
      slug: communities.slug,
    })
    .from(communityReplies)
    .innerJoin(communityTopics, eq(communityTopics.id, communityReplies.topicId))
    .innerJoin(communities, eq(communities.id, communityTopics.communityId))
    .where(eq(communityReplies.id, replyId))
    .limit(1);
  return row ?? null;
}

async function membership(communityId: string, userId: string) {
  const [row] = await db
    .select({ role: communityMembers.role })
    .from(communityMembers)
    .where(
      and(eq(communityMembers.communityId, communityId), eq(communityMembers.userId, userId)),
    )
    .limit(1);
  return row?.role ?? null;
}

async function countMembers(communityId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communityMembers)
    .where(eq(communityMembers.communityId, communityId));
  return Number(row?.count ?? 0);
}

async function communityCreateLimitError(userId: string) {
  const created = await countCreatedCommunities(userId);
  if (created >= COMMUNITY_CREATE_LIMIT) {
    return `Você pode criar até ${COMMUNITY_CREATE_LIMIT} comunidades.`;
  }
  return null;
}

function categoryCountError(categories: CommunityCategoryInput[]) {
  if (categories.length < COMMUNITY_CATEGORY_MIN) return "Escolha ao menos uma categoria.";
  if (categories.length > COMMUNITY_CATEGORY_MAX) {
    return `Uma comunidade pode ter no máximo ${COMMUNITY_CATEGORY_MAX} categorias.`;
  }
  return null;
}

let baseCategoriesReady: Promise<void> | null = null;

function ensureBaseCategories() {
  baseCategoriesReady ??= writeBaseCategories().catch((error: unknown) => {
    baseCategoriesReady = null;
    throw error;
  });
  return baseCategoriesReady;
}

async function writeBaseCategories() {
  const now = new Date();
  for (const [index, category] of COMMUNITY_CATEGORIES.entries()) {
    await db
      .insert(communityCategories)
      .values({
        id: category.id,
        label: category.label,
        labelKey: categoryLabelKey(category.label),
        group: category.group,
        sort: index,
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: communityCategories.id,
        set: {
          label: category.label,
          labelKey: categoryLabelKey(category.label),
          group: category.group,
          sort: index,
        },
      });
  }
}

async function topicCountsByCommunity(communityIds: string[]) {
  const map = new Map<string, number>();
  if (communityIds.length === 0) return map;

  const rows = await db
    .select({
      communityId: communityTopics.communityId,
      count: sql<number>`count(*)::int`,
    })
    .from(communityTopics)
    .where(inArray(communityTopics.communityId, communityIds))
    .groupBy(communityTopics.communityId);

  for (const row of rows) map.set(row.communityId, Number(row.count ?? 0));
  return map;
}

async function categoriesByCommunity(communityIds: string[]) {
  const map = new Map<string, CommunityCategoryRef[]>();
  if (communityIds.length === 0) return map;

  const rows = await db
    .select({
      communityId: communityCategoryLinks.communityId,
      id: communityCategories.id,
      label: communityCategories.label,
      group: communityCategories.group,
    })
    .from(communityCategoryLinks)
    .innerJoin(
      communityCategories,
      eq(communityCategories.id, communityCategoryLinks.categoryId),
    )
    .where(inArray(communityCategoryLinks.communityId, communityIds))
    .orderBy(asc(communityCategoryLinks.position));

  for (const row of rows) {
    const list = map.get(row.communityId) ?? [];
    list.push({ id: row.id, label: row.label, group: row.group });
    map.set(row.communityId, list);
  }
  return map;
}

async function categoriesForCommunity(communityId: string) {
  const map = await categoriesByCommunity([communityId]);
  return map.get(communityId) ?? [];
}

async function replaceCommunityCategories(
  communityId: string,
  inputs: CommunityCategoryInput[],
  userId: string,
): Promise<CommunityResult> {
  const resolved = await resolveCategoryInputs(inputs, userId);
  if (!resolved.ok) return resolved;

  await db
    .delete(communityCategoryLinks)
    .where(eq(communityCategoryLinks.communityId, communityId));
  await db.insert(communityCategoryLinks).values(
    resolved.categories.map((category, position) => ({
      communityId,
      categoryId: category.id,
      position,
    })),
  );
  return { ok: true };
}

async function resolveCategoryInputs(
  inputs: CommunityCategoryInput[],
  userId: string,
): Promise<CommunityResult<{ categories: CommunityCategoryRef[] }>> {
  await ensureBaseCategories();
  const resolved: CommunityCategoryRef[] = [];
  const seen = new Set<string>();

  for (const input of inputs) {
    const label = normalizeCategoryLabel(input.label ?? "");
    let category: CommunityCategoryRef | null = null;
    if (input.id) category = await findCategoryById(input.id);
    if (!category) {
      const labelError = categoryLabelError(label);
      if (labelError) return { ok: false, error: labelError };
      const created = await findOrCreateCategory(label, userId);
      if (!created.ok) return created;
      category = created.category;
    }
    if (seen.has(category.id)) continue;
    seen.add(category.id);
    resolved.push(category);
  }

  const countError = categoryCountError(resolved);
  if (countError) return { ok: false, error: countError };
  return { ok: true, categories: resolved };
}

async function findOrCreateCategory(
  label: string,
  userId: string,
): Promise<CommunityResult<{ category: CommunityCategoryRef }>> {
  const labelKey = categoryLabelKey(label);
  const existing = await findCategoryByKey(labelKey);
  if (existing) return { ok: true, category: existing };

  const baseId = categoryIdFromLabel(label);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const id = attempt === 0 ? baseId : `${baseId}-${attempt + 1}`;
    try {
      await db.insert(communityCategories).values({
        id,
        label,
        labelKey,
        group: CUSTOM_CATEGORY_GROUP,
        sort: CUSTOM_CATEGORY_SORT,
        createdBy: userId,
        createdAt: new Date(),
      });
      return { ok: true, category: { id, label, group: CUSTOM_CATEGORY_GROUP } };
    } catch (error) {
      const again = await findCategoryByKey(labelKey);
      if (again) return { ok: true, category: again };
      if (!isUniqueViolation(error)) throw error;
    }
  }

  return { ok: false, error: "Não foi possível criar essa categoria." };
}

async function findCategoryById(id: string) {
  const [row] = await db
    .select({
      id: communityCategories.id,
      label: communityCategories.label,
      group: communityCategories.group,
    })
    .from(communityCategories)
    .where(eq(communityCategories.id, id))
    .limit(1);
  return row ?? null;
}

async function findCategoryByKey(labelKey: string) {
  const [row] = await db
    .select({
      id: communityCategories.id,
      label: communityCategories.label,
      group: communityCategories.group,
    })
    .from(communityCategories)
    .where(eq(communityCategories.labelKey, labelKey))
    .limit(1);
  return row ?? null;
}

function isUniqueViolation(error: unknown) {
  const cause = error instanceof Error && "cause" in error ? String(error.cause) : "";
  const message = `${error instanceof Error ? error.message : String(error)} ${cause}`;
  return message.includes("23505") || message.toLowerCase().includes("duplicate");
}

async function allocateSlug(name: string) {
  const base = slugifyCommunityName(name);
  for (let index = 0; index < 40; index += 1) {
    const slug = withSlugSuffix(base, index);
    if (RESERVED_COMMUNITY_SLUGS.has(slug)) continue;
    const [existing] = await db
      .select({ id: communities.id })
      .from(communities)
      .where(eq(communities.slug, slug))
      .limit(1);
    if (!existing) return slug;
  }
  return `${base.slice(0, 60)}-${crypto.randomUUID().slice(0, 8)}`;
}

async function prepareOptionalImage(dataUrl: string | null, kind: "cover" | "avatar") {
  if (!dataUrl) return { ok: true as const, image: null as PreparedImage | null };
  const prepared = await prepareCommunityImage(dataUrl, kind === "cover" ? "cover" : "thumb");
  if (!prepared.ok) return prepared;
  return {
    ok: true as const,
    image: { bytes: prepared.bytes, mime: prepared.mime },
  };
}

async function prepareImageChange(change: ImageChange, kind: "cover" | "avatar") {
  if (change.type !== "replace") return { ok: true as const, change };
  const prepared = await prepareCommunityImage(
    change.dataUrl,
    kind === "cover" ? "cover" : "thumb",
  );
  if (!prepared.ok) return prepared;
  return {
    ok: true as const,
    change: {
      type: "replace" as const,
      image: { bytes: prepared.bytes, mime: prepared.mime },
    },
  };
}

async function applyImageChange(
  communityId: string,
  kind: "cover" | "avatar",
  change:
    | { type: "keep" }
    | { type: "remove" }
    | { type: "replace"; image: PreparedImage },
  now: Date,
) {
  if (change.type === "keep") return;
  if (change.type === "remove") {
    await clearImage(communityId, kind, now);
    return;
  }
  await writeImage(communityId, kind, change.image, now);
}

async function writeImage(
  communityId: string,
  kind: "cover" | "avatar",
  image: PreparedImage,
  now: Date,
) {
  if (kind === "cover") {
    await db
      .insert(communityCovers)
      .values({
        communityId,
        bytes: image.bytes,
        mime: image.mime,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: communityCovers.communityId,
        set: { bytes: image.bytes, mime: image.mime, updatedAt: now },
      });
    await db
      .update(communities)
      .set({ coverImage: communityCoverSrc(communityId, now), updatedAt: now })
      .where(eq(communities.id, communityId));
    return;
  }

  await db
    .insert(communityAvatars)
    .values({
      communityId,
      bytes: image.bytes,
      mime: image.mime,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: communityAvatars.communityId,
      set: { bytes: image.bytes, mime: image.mime, updatedAt: now },
    });
  await db
    .update(communities)
    .set({ avatarImage: communityAvatarSrc(communityId, now), updatedAt: now })
    .where(eq(communities.id, communityId));
}

async function clearImage(communityId: string, kind: "cover" | "avatar", now: Date) {
  if (kind === "cover") {
    await db.delete(communityCovers).where(eq(communityCovers.communityId, communityId));
    await db
      .update(communities)
      .set({ coverImage: null, updatedAt: now })
      .where(eq(communities.id, communityId));
    return;
  }

  await db.delete(communityAvatars).where(eq(communityAvatars.communityId, communityId));
  await db
    .update(communities)
    .set({ avatarImage: null, updatedAt: now })
    .where(eq(communities.id, communityId));
}

function toTopicItem(row: {
  id: string;
  title: string;
  isPinned: boolean;
  isLocked: boolean;
  createdAt: Date;
  updatedAt: Date;
  authorId: string;
  authorName: string | null;
  authorImage: string | null;
  avatarUpdatedAt: Date | null;
  replyCount: number;
}): CommunityTopicItem {
  return {
    id: row.id,
    title: row.title,
    isPinned: row.isPinned,
    isLocked: row.isLocked,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    replyCount: Number(row.replyCount ?? 0),
    noticeCount: 0,
    author: toPerson(row.authorId, row.authorName, row.authorImage, row.avatarUpdatedAt),
  };
}

function toPerson(
  id: string,
  name: string | null,
  image: string | null,
  avatarUpdatedAt: Date | null,
): CommunityPerson {
  return {
    id,
    name: displayName(name),
    image: personImage(id, image, avatarUpdatedAt),
  };
}

function personImage(userId: string, image: string | null, avatarUpdatedAt: Date | null) {
  if (avatarUpdatedAt) return avatarSrc(userId, avatarUpdatedAt);
  return image;
}

function displayName(name: string | null) {
  return name?.trim() || "Leitor";
}

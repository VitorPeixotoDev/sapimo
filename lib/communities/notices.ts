import { cache } from "react";
import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { isCommunityId } from "@/lib/communities/limits";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { db } from "@/src/db";
import {
  communities,
  communityReplies,
  communityReplyLikes,
  communityTopicReads,
  communityTopics,
} from "@/src/db/schema";

export type CommunityNoticeIndex = {
  total: number;
  byCommunity: Map<string, number>;
  byTopic: Map<string, number>;
};

export const loadCommunityNoticeIndex = cache(async (userId: string): Promise<CommunityNoticeIndex> => {
  const [replies, likes] = await Promise.all([
    unseenReplies(userId),
    unseenLikes(userId),
  ]);

  const byCommunity = new Map<string, number>();
  const byTopic = new Map<string, number>();

  for (const row of [...replies, ...likes]) {
    const count = Number(row.count ?? 0);
    if (count < 1) continue;
    byTopic.set(row.topicId, (byTopic.get(row.topicId) ?? 0) + count);
    byCommunity.set(row.communityId, (byCommunity.get(row.communityId) ?? 0) + count);
  }

  let total = 0;
  for (const count of byTopic.values()) total += count;

  return { total, byCommunity, byTopic };
});

export const countCommunityNotices = cache(async (userId: string) => {
  const index = await loadCommunityNoticeIndex(userId);
  return index.total;
});

export async function acknowledgeCommunityTopic(topicId: string) {
  const viewer = await requireDashboardViewer();
  if (!isCommunityId(topicId)) return { ok: false as const };

  const [topic] = await db
    .select({ id: communityTopics.id, slug: communities.slug })
    .from(communityTopics)
    .innerJoin(communities, eq(communities.id, communityTopics.communityId))
    .where(eq(communityTopics.id, topicId))
    .limit(1);
  if (!topic) return { ok: false as const };

  await markCommunityTopicSeen(viewer.userId, topic.id);
  return { ok: true as const, slug: topic.slug };
}

export async function markCommunityTopicSeen(userId: string, topicId: string) {
  const seenAt = new Date();
  await db
    .insert(communityTopicReads)
    .values({ userId, topicId, seenAt })
    .onConflictDoUpdate({
      target: [communityTopicReads.userId, communityTopicReads.topicId],
      set: { seenAt },
    });
}

function unseenReplies(userId: string) {
  return db
    .select({
      communityId: communityTopics.communityId,
      topicId: communityTopics.id,
      count: sql<number>`count(*)::int`.as("count"),
    })
    .from(communityReplies)
    .innerJoin(communityTopics, eq(communityTopics.id, communityReplies.topicId))
    .leftJoin(
      communityTopicReads,
      and(
        eq(communityTopicReads.topicId, communityTopics.id),
        eq(communityTopicReads.userId, userId),
      ),
    )
    .where(
      and(
        sql`${communityReplies.authorId} <> ${userId}`,
        or(
          eq(communityTopics.authorId, userId),
          sql`exists (
            select 1 from "communityReplies" parent
            where parent.id = ${communityReplies.parentId}
              and parent."authorId" = ${userId}
          )`,
        ),
        or(
          isNull(communityTopicReads.seenAt),
          gt(communityReplies.createdAt, communityTopicReads.seenAt),
        ),
      ),
    )
    .groupBy(communityTopics.communityId, communityTopics.id);
}

function unseenLikes(userId: string) {
  return db
    .select({
      communityId: communityTopics.communityId,
      topicId: communityTopics.id,
      count: sql<number>`count(*)::int`.as("count"),
    })
    .from(communityReplyLikes)
    .innerJoin(communityReplies, eq(communityReplies.id, communityReplyLikes.replyId))
    .innerJoin(communityTopics, eq(communityTopics.id, communityReplies.topicId))
    .leftJoin(
      communityTopicReads,
      and(
        eq(communityTopicReads.topicId, communityTopics.id),
        eq(communityTopicReads.userId, userId),
      ),
    )
    .where(
      and(
        eq(communityReplies.authorId, userId),
        sql`${communityReplyLikes.userId} <> ${userId}`,
        or(
          isNull(communityTopicReads.seenAt),
          gt(communityReplyLikes.createdAt, communityTopicReads.seenAt),
        ),
      ),
    )
    .groupBy(communityTopics.communityId, communityTopics.id);
}

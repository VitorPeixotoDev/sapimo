"use server";

import { revalidatePath } from "next/cache";
import { acknowledgeCommunityTopic as acknowledgeCommunityTopicRecord } from "@/lib/communities/notices";
import {
  createCommunity as createCommunityRecord,
  createReply as createReplyRecord,
  createTopic as createTopicRecord,
  deleteCommunity as deleteCommunityRecord,
  deleteReply as deleteReplyRecord,
  deleteTopic as deleteTopicRecord,
  joinCommunity as joinCommunityRecord,
  leaveCommunity as leaveCommunityRecord,
  removeMember as removeMemberRecord,
  searchCommunityCategories as searchCommunityCategoriesRecord,
  searchCommunityMembers as searchCommunityMembersRecord,
  setMemberRole as setMemberRoleRecord,
  toggleLockTopic as toggleLockTopicRecord,
  togglePinTopic as togglePinTopicRecord,
  toggleReplyLike as toggleReplyLikeRecord,
  updateCommunity as updateCommunityRecord,
  updateReply as updateReplyRecord,
  updateTopic as updateTopicRecord,
} from "@/lib/communities/dal";
import {
  communityHref,
  editCommunityHref,
  newTopicHref,
  topicHref,
} from "@/lib/communities/paths";
import type { CommunityCategoryInput, ImageChange } from "@/lib/communities/types";
import { COMUNIDADES_HREF } from "@/lib/dashboard/section";

function refreshCommunity(slug?: string, topicId?: string) {
  revalidatePath(COMUNIDADES_HREF);
  if (!slug) return;
  revalidatePath(communityHref(slug));
  revalidatePath(newTopicHref(slug));
  revalidatePath(editCommunityHref(slug));
  if (topicId) revalidatePath(topicHref(slug, topicId));
}

export async function createCommunity(input: {
  name: string;
  description: string;
  coverDataUrl: string | null;
  avatarDataUrl: string | null;
  categories: CommunityCategoryInput[];
}) {
  const result = await createCommunityRecord(input);
  if (result.ok) refreshCommunity(result.slug);
  return result;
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
) {
  const result = await updateCommunityRecord(slug, input);
  if (result.ok) refreshCommunity(result.slug);
  return result;
}

export async function searchCommunityCategories(query: string) {
  return searchCommunityCategoriesRecord(query);
}

export async function deleteCommunity(slug: string) {
  const result = await deleteCommunityRecord(slug);
  if (result.ok) refreshCommunity(slug);
  return result;
}

export async function joinCommunity(slug: string) {
  const result = await joinCommunityRecord(slug);
  if (result.ok) refreshCommunity(result.slug);
  return result;
}

export async function leaveCommunity(slug: string) {
  const result = await leaveCommunityRecord(slug);
  if (result.ok) refreshCommunity(result.slug);
  return result;
}

export async function setMemberRole(
  slug: string,
  userId: string,
  role: "member" | "moderator",
) {
  const result = await setMemberRoleRecord(slug, userId, role);
  if (result.ok) refreshCommunity(result.slug);
  return result;
}

export async function removeMember(slug: string, userId: string) {
  const result = await removeMemberRecord(slug, userId);
  if (result.ok) refreshCommunity(result.slug);
  return result;
}

export async function createTopic(slug: string, title: string, content: string) {
  const result = await createTopicRecord(slug, title, content);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function updateTopic(topicId: string, title: string, content: string) {
  const result = await updateTopicRecord(topicId, title, content);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function deleteTopic(topicId: string) {
  const result = await deleteTopicRecord(topicId);
  if (result.ok) refreshCommunity(result.slug);
  return result;
}

export async function createReply(
  topicId: string,
  content: string,
  parentId: string | null = null,
  gifDataUrl: string | null = null,
) {
  const result = await createReplyRecord(topicId, content, parentId, gifDataUrl);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function toggleReplyLike(replyId: string) {
  const result = await toggleReplyLikeRecord(replyId);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function updateReply(replyId: string, content: string) {
  const result = await updateReplyRecord(replyId, content);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function deleteReply(replyId: string) {
  const result = await deleteReplyRecord(replyId);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function togglePinTopic(topicId: string) {
  const result = await togglePinTopicRecord(topicId);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function toggleLockTopic(topicId: string) {
  const result = await toggleLockTopicRecord(topicId);
  if (result.ok) refreshCommunity(result.slug, result.topicId);
  return result;
}

export async function searchCommunityMembers(slug: string, query: string) {
  return searchCommunityMembersRecord(slug, query);
}

export async function acknowledgeCommunityTopic(topicId: string) {
  const result = await acknowledgeCommunityTopicRecord(topicId);
  if (result.ok) refreshCommunity(result.slug);
  return result;
}

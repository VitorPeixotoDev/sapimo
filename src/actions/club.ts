"use server";

import { revalidatePath } from "next/cache";
import {
  addClubComment,
  createOwnedClub,
  createOwnedClubPost,
  deleteOwnedClubComment,
  deleteOwnedClubPost,
  getOlderClubPosts,
  getOlderDiscoveryPosts,
  getOlderFollowedPosts,
  searchAuthorProfiles,
  recordClubPostShare,
  renameOwnedClub,
  updateOwnedClubCover,
  setClubCommentAuthorLike,
  setClubFollowing,
  setClubPostLike,
  updateOwnedClubComment,
  updateOwnedClubPost,
} from "@/lib/club/dal";
import { clubAuthorHref } from "@/lib/club/paths";
import { CLUBE_HREF, CLUBES_HREF } from "@/lib/dashboard/section";

function refreshClub(authorId?: string) {
  revalidatePath(CLUBE_HREF);
  revalidatePath(CLUBES_HREF);
  if (authorId) revalidatePath(clubAuthorHref(authorId));
}

export async function createAuthorClub(name: string) {
  const result = await createOwnedClub(name);
  if (result.ok) refreshClub();
  return result;
}

export async function renameAuthorClub(name: string) {
  const result = await renameOwnedClub(name);
  if (result.ok) refreshClub();
  return result;
}

export async function saveAuthorClubCover(
  caption: string,
  cover: { type: "keep" } | { type: "remove" } | { type: "replace"; dataUrl: string },
) {
  const result = await updateOwnedClubCover(caption, cover);
  if (result.ok) {
    refreshClub();
    revalidatePath("/dashboard/clube/[authorId]", "page");
  }
  return result;
}

export async function publishClubPost(body: string, coverDataUrl: string | null) {
  const result = await createOwnedClubPost(body, coverDataUrl);
  if (result.ok) refreshClub();
  return result;
}

export async function editClubPost(
  postId: string,
  body: string,
  cover: { type: "keep" } | { type: "remove" } | { type: "replace"; dataUrl: string },
) {
  const result = await updateOwnedClubPost(postId, body, cover);
  if (result.ok) refreshClub();
  return result;
}

export async function removeClubPost(postId: string) {
  const result = await deleteOwnedClubPost(postId);
  if (result.ok) refreshClub();
  return result;
}

export async function followAuthorClub(authorId: string, follow: boolean) {
  const result = await setClubFollowing(authorId, follow);
  if (result.ok) refreshClub(authorId);
  return result;
}

export async function commentOnClubPost(
  postId: string,
  body: string,
  parentId: string | null,
) {
  const result = await addClubComment(postId, body, parentId);
  if (result.ok) refreshClub();
  return result;
}

export async function editClubComment(commentId: string, body: string) {
  const result = await updateOwnedClubComment(commentId, body);
  if (result.ok) refreshClub();
  return result;
}

export async function removeClubComment(commentId: string) {
  const result = await deleteOwnedClubComment(commentId);
  if (result.ok) refreshClub();
  return result;
}

export async function likeClubComment(commentId: string, liked: boolean) {
  const result = await setClubCommentAuthorLike(commentId, liked);
  if (result.ok) refreshClub();
  return result;
}

export async function likeClubPost(postId: string, liked: boolean) {
  const result = await setClubPostLike(postId, liked);
  if (result.ok) refreshClub();
  return result;
}

export async function shareClubPost(postId: string) {
  const result = await recordClubPostShare(postId);
  if (result.ok) refreshClub(result.authorId);
  return result;
}

export async function loadMoreClubPosts(authorId: string, before: string) {
  return getOlderClubPosts(authorId, before);
}

export async function loadMoreDiscoveryPosts(before: string) {
  return getOlderDiscoveryPosts(before);
}

export async function loadMoreFollowedPosts(before: string) {
  return getOlderFollowedPosts(before);
}

export async function findAuthorProfiles(query: string) {
  const profiles = await searchAuthorProfiles(query);
  return { ok: true as const, profiles };
}

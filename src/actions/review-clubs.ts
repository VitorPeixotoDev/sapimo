"use server";

import { revalidatePath } from "next/cache";
import { RESENHAS_HREF } from "@/lib/dashboard/section";
import {
  getOlderDiscoveryReviews,
  getOlderFollowedReviews,
  searchReviewClubs as searchReviewClubsRecord,
} from "@/lib/review-clubs/feed";
import {
  createReview as createReviewRecord,
  createReviewClub as createReviewClubRecord,
  createReviewComment as createReviewCommentRecord,
  deleteReview as deleteReviewRecord,
  deleteReviewClub as deleteReviewClubRecord,
  deleteReviewComment as deleteReviewCommentRecord,
  followReviewClub as followReviewClubRecord,
  toggleCommentLove as toggleCommentLoveRecord,
  toggleReviewLove as toggleReviewLoveRecord,
  unfollowReviewClub as unfollowReviewClubRecord,
  updateReview as updateReviewRecord,
  updateReviewClub as updateReviewClubRecord,
  updateReviewComment as updateReviewCommentRecord,
} from "@/lib/review-clubs/dal";
import {
  editReviewClubHref,
  editReviewHref,
  newReviewHref,
  reviewClubHref,
  reviewHref,
} from "@/lib/review-clubs/paths";
import type { ReviewCoverChange } from "@/lib/review-clubs/types";

function refresh(slug?: string, reviewId?: string) {
  revalidatePath(RESENHAS_HREF);
  if (!slug) return;
  revalidatePath(reviewClubHref(slug));
  revalidatePath(editReviewClubHref(slug));
  revalidatePath(newReviewHref(slug));
  if (!reviewId) return;
  revalidatePath(reviewHref(slug, reviewId));
  revalidatePath(editReviewHref(slug, reviewId));
}

export async function loadMoreFollowedReviews(before: string) {
  return getOlderFollowedReviews(before);
}

export async function loadMoreDiscoveryReviews(before: string) {
  return getOlderDiscoveryReviews(before);
}

export async function searchReviewClubs(query: string) {
  const clubs = await searchReviewClubsRecord(query);
  return { ok: true as const, clubs };
}

export async function createReviewClub(input: {
  name: string;
  description: string;
  coverDataUrl: string | null;
  avatarDataUrl: string | null;
}) {
  const result = await createReviewClubRecord(input);
  if (result.ok) refresh(result.slug);
  return result;
}

export async function updateReviewClub(
  slug: string,
  input: {
    name: string;
    description: string;
    cover: ReviewCoverChange;
    avatar: ReviewCoverChange;
  },
) {
  const result = await updateReviewClubRecord(slug, input);
  if (result.ok) refresh(result.slug);
  return result;
}

export async function deleteReviewClub(slug: string) {
  const result = await deleteReviewClubRecord(slug);
  if (result.ok) refresh(slug);
  return result;
}

export async function followReviewClub(slug: string) {
  const result = await followReviewClubRecord(slug);
  if (result.ok) refresh(result.slug);
  return result;
}

export async function unfollowReviewClub(slug: string) {
  const result = await unfollowReviewClubRecord(slug);
  if (result.ok) refresh(result.slug);
  return result;
}

export async function createReview(
  slug: string,
  input: { title: string; content: string; coverDataUrl: string | null },
) {
  const result = await createReviewRecord(slug, input);
  if (result.ok) refresh(result.slug, result.reviewId);
  return result;
}

export async function updateReview(
  reviewId: string,
  input: { title: string; content: string; cover: ReviewCoverChange },
) {
  const result = await updateReviewRecord(reviewId, input);
  if (result.ok) refresh(result.slug, result.reviewId);
  return result;
}

export async function deleteReview(reviewId: string) {
  const result = await deleteReviewRecord(reviewId);
  if (result.ok) refresh(result.slug);
  return result;
}

export async function toggleReviewLove(reviewId: string) {
  const result = await toggleReviewLoveRecord(reviewId);
  if (result.ok) refresh(result.slug, result.reviewId);
  return result;
}

export async function createReviewComment(
  reviewId: string,
  content: string,
  parentId: string | null = null,
) {
  const result = await createReviewCommentRecord(reviewId, content, parentId);
  if (result.ok) refresh(result.slug, result.reviewId);
  return result;
}

export async function updateReviewComment(commentId: string, content: string) {
  const result = await updateReviewCommentRecord(commentId, content);
  if (result.ok) refresh(result.slug, result.reviewId);
  return result;
}

export async function deleteReviewComment(commentId: string) {
  const result = await deleteReviewCommentRecord(commentId);
  if (result.ok) refresh(result.slug, result.reviewId);
  return result;
}

export async function toggleCommentLove(commentId: string) {
  const result = await toggleCommentLoveRecord(commentId);
  if (result.ok) refresh(result.slug, result.reviewId);
  return result;
}

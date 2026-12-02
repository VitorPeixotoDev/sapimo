import type { ReviewClubFollowRole } from "@/src/db/schema";

export function isReviewClubFollower(role: ReviewClubFollowRole | null) {
  return role !== null;
}

export function isReviewClubOwner(role: ReviewClubFollowRole | null) {
  return role === "owner";
}

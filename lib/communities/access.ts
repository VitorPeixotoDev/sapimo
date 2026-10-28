import type { CommunityMemberRole } from "@/src/db/schema";

export function canModerate(role: CommunityMemberRole | null) {
  return role === "owner" || role === "moderator";
}

export function isMember(role: CommunityMemberRole | null) {
  return role !== null;
}

export function canEditPost(
  role: CommunityMemberRole | null,
  authorId: string,
  viewerId: string,
) {
  return authorId === viewerId || canModerate(role);
}

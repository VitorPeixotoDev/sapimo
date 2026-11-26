import type { CommunityMemberRole } from "@/src/db/schema";

export type { CommunityMemberRole };

export type CommunityResult<T extends object = Record<never, never>> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export type CommunityPerson = {
  id: string;
  name: string;
  image: string | null;
};

export type CommunityCard = {
  id: string;
  name: string;
  slug: string;
  description: string;
  coverImage: string | null;
  avatarImage: string | null;
  memberCount: number;
  noticeCount: number;
  categories: CommunityCategoryRef[];
};

export type OwnedCommunity = CommunityCard & {
  topicCount: number;
};

export type CommunityDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  coverImage: string | null;
  avatarImage: string | null;
  creatorId: string;
  memberCount: number;
  viewerRole: CommunityMemberRole | null;
  createdAt: string;
  categories: CommunityCategoryRef[];
};

export type CommunityTopicItem = {
  id: string;
  title: string;
  isPinned: boolean;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
  replyCount: number;
  noticeCount: number;
  author: CommunityPerson;
};

export type CommunityMemberView = {
  userId: string;
  name: string;
  username: string;
  image: string | null;
  role: CommunityMemberRole;
  joinedAt: string;
};

export type CommunityTopicDetail = {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
  author: CommunityPerson;
};

export type CommunityReplyView = {
  id: string;
  parentId: string | null;
  content: string;
  gifUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  likedByViewer: boolean;
  author: CommunityPerson;
  replies: CommunityReplyView[];
};

export type ImageChange =
  | { type: "keep" }
  | { type: "remove" }
  | { type: "replace"; dataUrl: string };

export type CommunityExploreFilter = "todas" | "minhas";

export type CommunityCategoryRef = {
  id: string;
  label: string;
  group: string;
};

export type CommunityCategoryInput = {
  id: string | null;
  label: string;
};

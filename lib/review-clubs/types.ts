import type { ReviewClubFollowRole } from "@/src/db/schema";

export type { ReviewClubFollowRole };

export type ReviewClubResult<T extends object = Record<never, never>> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export type ReviewPerson = {
  id: string;
  name: string;
  image: string | null;
  author: boolean;
};

export type ReviewClubCard = {
  id: string;
  name: string;
  slug: string;
  description: string;
  followerCount: number;
  reviewCount: number;
};

export type ReviewClubDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  coverImage: string | null;
  avatarImage: string | null;
  creatorId: string;
  followerCount: number;
  viewerRole: ReviewClubFollowRole | null;
  createdAt: string;
};

export type ReviewClubExploreFilter = "todas" | "minhas";

export type ReviewListItem = {
  id: string;
  title: string;
  excerpt: string;
  coverImage: string | null;
  createdAt: string;
  loveCount: number;
  commentCount: number;
  author: ReviewPerson;
};

export type ReviewDetail = {
  id: string;
  title: string;
  content: string;
  coverImage: string | null;
  createdAt: string;
  updatedAt: string;
  loveCount: number;
  lovedByViewer: boolean;
  author: ReviewPerson;
};

export type ReviewCommentView = {
  id: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  loveCount: number;
  lovedByViewer: boolean;
  author: ReviewPerson;
  replies: ReviewCommentView[];
};

export type ReviewFeedReply = {
  id: string;
  authorId: string;
  authorName: string;
  authorImage: string | null;
  isAuthor: boolean;
  content: string;
  createdAt: string;
};

export type ReviewFeedComment = ReviewFeedReply & {
  replies: ReviewFeedReply[];
};

export type ReviewFeedReview = {
  id: string;
  title: string;
  content: string;
  coverImage: string | null;
  createdAt: string;
  updatedAt: string;
  loveCount: number;
  lovedByViewer: boolean;
  comments: ReviewFeedComment[];
};

export type DiscoveryReview = {
  clubId: string;
  clubSlug: string;
  clubName: string;
  authorId: string;
  authorName: string;
  authorImage: string | null;
  isAuthor: boolean;
  following: boolean;
  owned: boolean;
  review: ReviewFeedReview;
};

export type ReviewClubSearchHit = {
  clubId: string;
  name: string;
  slug: string;
  description: string;
  creatorName: string;
  username: string;
  image: string | null;
  following: boolean;
  owned: boolean;
  href: string;
};

export type ReviewCoverChange =
  | { type: "keep" }
  | { type: "remove" }
  | { type: "replace"; dataUrl: string };

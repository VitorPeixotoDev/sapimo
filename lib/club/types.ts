export type ClubCommentView = {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  authorImage: string | null;
  isAuthor: boolean;
  body: string;
  createdAt: string;
  updatedAt: string;
  likedByAuthor: boolean;
  replies: ClubReplyView[];
};

export type ClubReplyView = Omit<ClubCommentView, "replies" | "likedByAuthor">;

export type ClubPostView = {
  id: string;
  body: string;
  hasCover: boolean;
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  shareCount: number;
  likedByViewer: boolean;
  comments: ClubCommentView[];
};

export type FollowedClub = {
  authorId: string;
  authorName: string;
  authorImage: string | null;
  clubName: string;
  href: string;
};

export type DiscoveryClubPost = {
  authorId: string;
  authorName: string;
  authorImage: string | null;
  clubName: string;
  following: boolean;
  post: ClubPostView;
};

export type ProfileSearchHit = {
  authorId: string;
  authorName: string;
  username: string;
  authorImage: string | null;
  clubName: string | null;
  following: boolean;
  isAuthor: boolean;
  href: string;
};

export type ClubPageData = {
  authorId: string;
  authorName: string;
  authorImage: string | null;
  canPublish: boolean;
  isOwner: boolean;
  following: boolean;
  followerCount: number;
  club: {
    name: string;
    caption: string;
    hasCover: boolean;
    coverUpdatedAt: string | null;
  } | null;
  posts: ClubPostView[];
  hasMore: boolean;
};

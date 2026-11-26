import type { TastingRatingScore } from "@/lib/tasting/rating";
import type { TastingRun } from "@/lib/tasting/content";

export type TastingListItem = {
  chapterId: string;
  manuscriptId: string;
  bookTitle: string;
  chapterTitle: string;
  authorId: string;
  authorName: string;
  authorUsername: string | null;
  authorImage: string | null;
  excerpt: string;
  synopsis: string;
  wordCount: number;
  truncated: boolean;
  createdAt: string;
  updatedAt: string;
  saved: boolean;
  viewed: boolean;
  own: boolean;
  templateId: string;
  authorFavoriteAuthors: string[];
  authorFavoriteGenres: string[];
  saveCount: number;
  viewCount: number;
  commentCount: number;
  shareCount: number;
  satisfaction: TastingRatingScore | null;
};

export type TastingComment = {
  id: string;
  body: string;
  quote: string | null;
  paragraphIndex: number | null;
  startOffset: number | null;
  endOffset: number | null;
  createdAt: string;
  userId: string;
  authorName: string;
  authorImage: string | null;
  isAuthor: boolean;
  own: boolean;
};

export type TastingChapter = TastingListItem & {
  paragraphs: string[];
  formatting: TastingRun[][];
  comments: TastingComment[];
  rating: TastingRatingScore | null;
};

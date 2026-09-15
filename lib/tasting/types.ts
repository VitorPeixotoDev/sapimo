export type TastingListItem = {
  chapterId: string;
  bookTitle: string;
  chapterTitle: string;
  authorName: string;
  excerpt: string;
  wordCount: number;
  truncated: boolean;
  updatedAt: string;
};

export type TastingChapter = TastingListItem & {
  paragraphs: string[];
};

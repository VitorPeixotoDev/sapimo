import type { TastingListItem } from "@/lib/tasting/types";

export function uniqueSavedBooks(items: TastingListItem[]): TastingListItem[] {
  const seen = new Set<string>();
  const books: TastingListItem[] = [];

  for (const item of items) {
    const key = item.manuscriptId || item.chapterId;
    if (seen.has(key)) continue;
    seen.add(key);
    books.push(item);
  }

  return books;
}

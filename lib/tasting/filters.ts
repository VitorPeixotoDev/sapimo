import type { LiteraryPreferences } from "@/lib/onboarding";
import { recommendationScore } from "@/lib/tasting/categorize";
import type { TastingListItem } from "@/lib/tasting/types";

export const TASTING_FILTERS = [
  { id: "recent", label: "Recentes" },
  { id: "recommended", label: "Recomendados" },
  { id: "shared", label: "Compartilhados" },
  { id: "saved", label: "Salvos" },
  { id: "viewed", label: "Visualizados" },
  { id: "commented", label: "Comentados" },
] as const;

export type TastingFilter = (typeof TASTING_FILTERS)[number]["id"];

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export function applyTastingFilter(
  items: TastingListItem[],
  reader: LiteraryPreferences,
  filter: TastingFilter,
): TastingListItem[] {
  const ranked = [...items];

  if (filter === "recent") {
    const since = Date.now() - MONTH_MS;
    return ranked
      .filter((item) => Date.parse(item.createdAt) >= since)
      .sort(byDate);
  }

  ranked.sort((a, b) => {
    const diff = metric(b, reader, filter) - metric(a, reader, filter);
    if (diff !== 0) return diff;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

  return ranked;
}

function metric(
  item: TastingListItem,
  reader: LiteraryPreferences,
  filter: TastingFilter,
) {
  if (filter === "recommended") return recommendationScore(item, reader);
  if (filter === "shared") return item.shareCount;
  if (filter === "saved") return item.saveCount;
  if (filter === "viewed") return item.viewCount;
  if (filter === "commented") return item.commentCount;
  return Date.parse(item.createdAt);
}

function byDate(a: TastingListItem, b: TastingListItem) {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

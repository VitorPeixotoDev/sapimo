import type { LiteraryPreferences } from "@/lib/onboarding";
import { compareTastingsByNewest } from "@/lib/tasting/categorize";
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
  _reader: LiteraryPreferences,
  filter: TastingFilter,
): TastingListItem[] {
  const matched = items.filter((item) => matchesFilter(item, filter));
  return matched.sort(compareTastingsByNewest);
}

function matchesFilter(item: TastingListItem, filter: TastingFilter) {
  if (filter === "recent") return Date.parse(item.createdAt) >= Date.now() - MONTH_MS;
  if (filter === "shared") return item.shareCount > 0;
  if (filter === "saved") return item.saveCount > 0;
  if (filter === "viewed") return item.viewCount > 0;
  if (filter === "commented") return item.commentCount > 0;
  return true;
}

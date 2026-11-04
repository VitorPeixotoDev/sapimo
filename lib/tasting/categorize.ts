import {
  getAuthorProperties,
  normalizeSearch,
} from "@/lib/onboarding/authors";
import type { LiteraryPreferences } from "@/lib/onboarding";
import {
  getProjectTemplate,
  getTemplateStyle,
  TEMPLATE_STYLES,
} from "@/lib/manuscript/templates";
import type { TastingListItem } from "@/lib/tasting/types";

export type TastingShelfGroup = {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  items: TastingListItem[];
  vacant?: boolean;
  suggestions?: TastingListItem[];
};

const FOLDED_INTO_STYLE = new Set([
  "romance_3_acts",
  "short_story",
  "chronicle_observational",
]);

const SHELF_STYLE_ORDER = [
  "romance",
  "short_story",
  "poetry",
  "chronicle",
  "screenplay",
  "academic",
];

function stylesInShelfOrder() {
  const rank = new Map(SHELF_STYLE_ORDER.map((id, index) => [id, index]));
  return [...TEMPLATE_STYLES].sort(
    (a, b) => (rank.get(a.id) ?? SHELF_STYLE_ORDER.length) - (rank.get(b.id) ?? SHELF_STYLE_ORDER.length),
  );
}

export function tastingFormLabel(templateId: string) {
  return getTemplateStyle(templateId)?.name ?? "Degustação";
}

export function sortTastingsByNewest(items: TastingListItem[]) {
  return [...items].sort(compareTastingsByNewest);
}

export function compareTastingsByNewest(a: TastingListItem, b: TastingListItem) {
  const aTime = Date.parse(a.createdAt);
  const bTime = Date.parse(b.createdAt);
  const aValid = Number.isFinite(aTime);
  const bValid = Number.isFinite(bTime);
  if (aValid && bValid && aTime !== bTime) return bTime - aTime;
  if (aValid !== bValid) return aValid ? -1 : 1;
  return a.chapterId.localeCompare(b.chapterId);
}

export function buildTastingGroups(
  items: TastingListItem[],
  reader: LiteraryPreferences,
  options?: { catalog?: TastingListItem[]; includeVacant?: boolean },
): TastingShelfGroup[] {
  const catalog = options?.catalog ?? items;
  const includeVacant = options?.includeVacant ?? true;
  const groups: TastingShelfGroup[] = [];

  for (const style of stylesInShelfOrder()) {
    const styleItems = sortTastingsByNewest(
      items.filter((item) => styleIdOf(item.templateId) === style.id),
    );
    const published = catalog.some((item) => styleIdOf(item.templateId) === style.id);

    if (styleItems.length > 0) {
      groups.push({
        id: `degustacao-${style.id}`,
        kicker: "Categoria",
        title: style.name,
        subtitle: style.description,
        items: styleItems,
      });
    } else if (!published && includeVacant) {
      groups.push({
        id: `degustacao-${style.id}`,
        kicker: "Categoria",
        title: style.name,
        subtitle: style.description,
        items: [],
        vacant: true,
        suggestions: suggestTastings(
          catalog.filter((item) => styleIdOf(item.templateId) !== style.id),
          reader,
        ),
      });
    }

    for (const templateId of style.templateIds) {
      if (FOLDED_INTO_STYLE.has(templateId)) continue;
      const template = getProjectTemplate(templateId);
      if (!template) continue;
      const templateItems = sortTastingsByNewest(
        items.filter((item) => item.templateId === template.template_id),
      );
      if (templateItems.length === 0) continue;
      groups.push({
        id: `degustacao-${style.id}-${template.template_id}`,
        kicker: style.name,
        title: template.name,
        subtitle: template.description,
        items: templateItems,
      });
    }
  }

  const knownTemplates = new Set(
    TEMPLATE_STYLES.flatMap((style) => style.templateIds),
  );
  const leftover = sortTastingsByNewest(
    items.filter((item) => !knownTemplates.has(item.templateId)),
  );
  if (leftover.length > 0) {
    groups.push({
      id: "degustacao-outros",
      kicker: "Categoria",
      title: "Outros textos",
      subtitle: "Degustações cuja forma ainda não entra nas categorias do editor.",
      items: leftover,
    });
  }

  return groups;
}

export function authorCategoryShelves(items: TastingListItem[]): TastingShelfGroup[] {
  const groups: TastingShelfGroup[] = [];

  for (const style of stylesInShelfOrder()) {
    const styleItems = sortTastingsByNewest(
      items.filter((item) => styleIdOf(item.templateId) === style.id),
    );
    if (styleItems.length === 0) continue;
    groups.push({
      id: `perfil-${style.id}`,
      kicker: "Categoria",
      title: style.name,
      subtitle: style.description,
      items: styleItems,
    });
  }

  const knownTemplates = new Set(
    TEMPLATE_STYLES.flatMap((style) => style.templateIds),
  );
  const leftover = sortTastingsByNewest(
    items.filter((item) => !knownTemplates.has(item.templateId)),
  );
  if (leftover.length > 0) {
    groups.push({
      id: "perfil-outros",
      kicker: "Categoria",
      title: "Outros textos",
      subtitle: "Degustações cuja forma ainda não entra nas categorias do editor.",
      items: leftover,
    });
  }

  return groups;
}

export function recommendationScore(
  item: TastingListItem,
  reader: LiteraryPreferences,
) {
  const sharedAuthorCount = sharedNames(
    item.authorFavoriteAuthors,
    reader.favoriteAuthors,
  ).length;

  const readerGenres = new Set(reader.favoriteGenres.map(normalizeSearch));
  const sharedGenreCount = item.authorFavoriteGenres.filter((genre) =>
    readerGenres.has(normalizeSearch(genre)),
  ).length;

  const itemAuthorProps = getAuthorProperties(item.authorFavoriteAuthors);
  const readerAuthorProps = getAuthorProperties(reader.favoriteAuthors);

  const sharedSimilarCount = sharedCategories(
    itemAuthorProps.similarTo,
    readerAuthorProps.ids,
  ).length;
  const sharedTagsCount = sharedCategories(
    itemAuthorProps.tags,
    readerAuthorProps.tags,
  ).length;
  const sharedCategoryCount = sharedCategories(
    itemAuthorProps.categories,
    readerAuthorProps.categories,
  ).length;

  return (
    sharedAuthorCount * 8 +
    sharedSimilarCount * 5 +
    sharedGenreCount * 3 +
    sharedTagsCount * 2 +
    sharedCategoryCount
  );
}

function suggestTastings(items: TastingListItem[], reader: LiteraryPreferences) {
  return [...items].sort((a, b) => {
    const score = recommendationScore(b, reader) - recommendationScore(a, reader);
    if (score !== 0) return score;
    return compareTastingsByNewest(a, b);
  });
}

function styleIdOf(templateId: string) {
  return getTemplateStyle(templateId)?.id ?? null;
}

function sharedNames(authorNames: string[], readerNames: string[]) {
  const reader = new Set(readerNames.map(normalizeSearch));
  return authorNames.filter((name) => reader.has(normalizeSearch(name)));
}

function sharedCategories(author: Set<string>, reader: Set<string>) {
  return [...author].filter((category) => reader.has(category));
}

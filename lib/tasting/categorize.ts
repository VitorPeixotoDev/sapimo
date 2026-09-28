import {
  findCatalogAuthor,
  normalizeSearch,
} from "@/lib/onboarding/authors";
import { GENRE_OPTIONS } from "@/lib/onboarding/options";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { getTemplateStyle } from "@/lib/manuscript/templates";
import type { TastingListItem } from "@/lib/tasting/types";

export type TastingShelfGroup = {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  items: TastingListItem[];
};

const ROMANCE_STYLE = "romance";
const STORY_STYLE = "short_story";

export function tastingFormLabel(templateId: string) {
  return getTemplateStyle(templateId)?.name ?? "Degustação";
}

export function buildTastingGroups(
  items: TastingListItem[],
  reader: LiteraryPreferences,
): TastingShelfGroup[] {
  const readerAuthors = reader.favoriteAuthors;
  const readerGenres = new Set(reader.favoriteGenres.map(normalizeSearch));
  const readerCategories = categoriesOf(readerAuthors);

  const romance = items.filter(
    (item) => getTemplateStyle(item.templateId)?.id === ROMANCE_STYLE,
  );
  const stories = items.filter(
    (item) => getTemplateStyle(item.templateId)?.id === STORY_STYLE,
  );

  const referenced = items
    .map((item) => ({
      item,
      shared: sharedNames(item.authorFavoriteAuthors, readerAuthors),
    }))
    .filter((entry) => entry.shared.length > 0);

  const referenceItems = referenced.map((entry) => entry.item);
  const sharedAuthorNames = unique(
    referenced.flatMap((entry) => entry.shared),
  );

  const groups: TastingShelfGroup[] = [];

  if (romance.length > 0) {
    groups.push({
      id: "degustacao-romance",
      kicker: "Forma",
      title: "Trechos de romance",
      subtitle:
        "Capítulos de romances construídos para fôlego longo, no ritmo de um livro.",
      items: romance,
    });
  }

  if (stories.length > 0) {
    groups.push({
      id: "degustacao-contos",
      kicker: "Forma",
      title: "Contos",
      subtitle:
        "Peças curtas, feitas para um único efeito — um gosto rápido da voz do autor.",
      items: stories,
    });
  }

  if (referenceItems.length > 0) {
    groups.push({
      id: "degustacao-referencias",
      kicker: "Afinidade",
      title: "Referências dos autores",
      subtitle: referenceSubtitle(sharedAuthorNames),
      items: referenceItems,
    });
  }

  for (const genre of GENRE_OPTIONS) {
    const genreItems = items.filter((item) =>
      item.authorFavoriteGenres.some(
        (value) =>
          normalizeSearch(value) === normalizeSearch(genre.label) &&
          readerGenres.has(normalizeSearch(genre.label)),
      ),
    );

    if (genreItems.length === 0) continue;

    groups.push({
      id: `degustacao-genero-${genre.value}`,
      kicker: "Categoria",
      title: genre.label,
      subtitle:
        "Gênero em comum entre a sua leitura e a cabeceira de quem escreveu.",
      items: genreItems,
    });
  }

  const categoryLabels = unique(
    items.flatMap((item) =>
      sharedCategories(categoriesOf(item.authorFavoriteAuthors), readerCategories),
    ),
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));

  for (const label of categoryLabels) {
    const categoryItems = items.filter((item) =>
      sharedCategories(
        categoriesOf(item.authorFavoriteAuthors),
        readerCategories,
      ).includes(label),
    );

    if (categoryItems.length === 0) continue;

    groups.push({
      id: `degustacao-universo-${normalizeSearch(label).replace(/\s+/g, "-")}`,
      kicker: "Universo",
      title: label,
      subtitle:
        "A mesma prateleira dos autores de cabeceira que vocês dois frequentam.",
      items: categoryItems,
    });
  }

  const placed = new Set(groups.flatMap((group) => group.items.map((item) => item.chapterId)));
  const leftover = items.filter((item) => !placed.has(item.chapterId));

  if (leftover.length > 0) {
    groups.push({
      id: "degustacao-outros",
      kicker: "Degustação",
      title: "Outros trechos",
      subtitle: "Disponíveis na biblioteca, ainda sem um encaixe mais específico.",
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
  const sharedCategoryCount = sharedCategories(
    categoriesOf(item.authorFavoriteAuthors),
    categoriesOf(reader.favoriteAuthors),
  ).length;

  return sharedAuthorCount * 4 + sharedGenreCount * 2 + sharedCategoryCount;
}

function sharedNames(authorNames: string[], readerNames: string[]) {
  const reader = new Set(readerNames.map(normalizeSearch));
  return authorNames.filter((name) => reader.has(normalizeSearch(name)));
}

function categoriesOf(names: string[]) {
  return new Set(
    names
      .map((name) => findCatalogAuthor(name)?.category)
      .filter((category): category is string => Boolean(category)),
  );
}

function sharedCategories(author: Set<string>, reader: Set<string>) {
  return [...author].filter((category) => reader.has(category));
}

function unique(values: string[]) {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const key = normalizeSearch(value);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }

  return result;
}

function referenceSubtitle(names: string[]) {
  if (names.length === 0) {
    return "A cabeceira de quem escreveu cruza com a sua.";
  }

  const shown = names.slice(0, 3);
  const extra = names.length - shown.length;
  const listed = formatNameList(shown);
  const suffix = extra > 0 ? ` e mais ${extra}` : "";

  return `Vocês dois têm ${listed}${suffix} na cabeceira.`;
}

function formatNameList(names: string[]) {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} e ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

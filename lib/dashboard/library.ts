import {
  catalogAuthors,
  findCatalogAuthor,
  getAuthorProperties,
  type CatalogAuthor,
} from "@/lib/onboarding/authors";

export type LibraryAuthor = {
  name: string;
  category: string;
  tags: string[];
};

const DISCOVER_LIMIT = 8;

export function buildLibraryShelf(favoriteAuthors: string[]): {
  favorites: LibraryAuthor[];
  discover: LibraryAuthor[];
} {
  const favorites = favoriteAuthors.map((name) => {
    const catalog = findCatalogAuthor(name);

    return {
      name,
      category: catalog?.category ?? "Cabeceira",
      tags: catalog?.tags.length ? catalog.tags : ["Favorito"],
    };
  });

  const favoriteCatalog = favoriteAuthors
    .map((name) => findCatalogAuthor(name))
    .filter((author): author is CatalogAuthor => Boolean(author));
  const favoriteNames = new Set(favoriteCatalog.map((author) => author.name));
  const reader = getAuthorProperties(favoriteAuthors);

  const discover = catalogAuthors
    .filter((author) => !favoriteNames.has(author.name))
    .map((author) => ({
      author,
      score: authorSuggestionScore(author, favoriteCatalog, reader),
    }))
    .filter((item) => item.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.author.name.localeCompare(b.author.name, "pt"),
    )
    .slice(0, DISCOVER_LIMIT)
    .map(({ author }) => ({
      name: author.name,
      category: author.category,
      tags: author.tags,
    }));

  return { favorites, discover };
}

function authorSuggestionScore(
  author: CatalogAuthor,
  favorites: CatalogAuthor[],
  reader: ReturnType<typeof getAuthorProperties>,
) {
  let similarCount = 0;

  for (const favorite of favorites) {
    const favoritePointsHere = favorite.similarTo?.includes(author.id) ?? false;
    const authorPointsAtFavorite =
      author.similarTo?.some((id) => id === favorite.id) ?? false;
    if (favoritePointsHere || authorPointsAtFavorite) similarCount += 1;
  }

  const sharedTagsCount = author.tags.filter((tag) => reader.tags.has(tag)).length;
  const sharedCategoryCount = reader.categories.has(author.category) ? 1 : 0;

  return similarCount * 5 + sharedTagsCount * 2 + sharedCategoryCount;
}

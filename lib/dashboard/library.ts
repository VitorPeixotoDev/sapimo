import {
  catalogAuthors,
  findCatalogAuthor,
  normalizeSearch,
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

  const favoriteNames = new Set(
    favorites.map((author) => normalizeSearch(author.name)),
  );
  const favoriteTags = new Set(
    favorites.flatMap((author) => author.tags.map(normalizeSearch)),
  );
  const favoriteCategories = new Set(
    favorites.map((author) => normalizeSearch(author.category)),
  );

  const scored = catalogAuthors
    .filter((author) => !favoriteNames.has(normalizeSearch(author.name)))
    .map((author) => {
      const tagScore = author.tags.filter((tag) =>
        favoriteTags.has(normalizeSearch(tag)),
      ).length;
      const categoryScore = favoriteCategories.has(
        normalizeSearch(author.category),
      )
        ? 1
        : 0;

      return { author, score: tagScore * 2 + categoryScore };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, DISCOVER_LIMIT)
    .map(({ author }) => ({
      name: author.name,
      category: author.category,
      tags: author.tags,
    }));

  return { favorites, discover: scored };
}

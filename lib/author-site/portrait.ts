import type { AuthorPageData } from "@/lib/author-site/page-data";

export function authorSiteDisplayName(data: AuthorPageData) {
  const name = (data.header.authorName || data.hero.name).replace(/\n/g, " ").trim();
  return name || "Autor";
}

export function authorProfilePortrait(data: AuthorPageData) {
  if (data.templateId === "editorial-classico") {
    return firstImage(data.about.image, data.about.authorImage, data.hero.authorImage);
  }
  if (data.templateId === "profissional-moderno") {
    return firstImage(data.hero.authorImage, data.about.authorImage, data.about.image);
  }
  return firstImage(data.hero.authorImage, data.about.authorImage, data.about.image);
}

function firstImage(...values: string[]) {
  return values.find((value) => value.trim().length > 0)?.trim() ?? "";
}

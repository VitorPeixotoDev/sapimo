import type { MetadataRoute } from "next";
import { isAuthorSlug } from "@/lib/author-site/slug";
import { authorSiteHref } from "@/lib/author-site/paths";
import { shopBookHref } from "@/lib/shop/paths";
import { SITE_ORIGIN } from "@/lib/site";
import { authorShopBooks, authorSites } from "@/src/db/schema";

export const revalidate = 3600;

function staticRoutes(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_ORIGIN,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = staticRoutes();

  try {
    const { db } = await import("@/src/db");
    const [sites, books] = await Promise.all([
      db
        .select({
          slug: authorSites.slug,
          updatedAt: authorSites.updatedAt,
        })
        .from(authorSites),
      db
        .select({
          id: authorShopBooks.id,
          updatedAt: authorShopBooks.updatedAt,
        })
        .from(authorShopBooks),
    ]);

    for (const site of sites) {
      if (!isAuthorSlug(site.slug)) continue;
      pages.push({
        url: `${SITE_ORIGIN}${authorSiteHref(site.slug)}`,
        lastModified: site.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }

    for (const book of books) {
      pages.push({
        url: `${SITE_ORIGIN}${shopBookHref(book.id)}`,
        lastModified: book.updatedAt,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  } catch {
    return pages;
  }

  return pages;
}

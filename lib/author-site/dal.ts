import { cache } from "react";
import { eq } from "drizzle-orm";
import { parseAuthorPageData } from "@/lib/author-site/hydrate";
import { authorSiteHref } from "@/lib/author-site/paths";
import type { AuthorPageData } from "@/lib/author-site/page-data";
import {
  authorSlugCandidate,
  isAuthorSlug,
  slugifyAuthorName,
} from "@/lib/author-site/slug";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import { getSubscriberAuthors, SUBSCRIBER_AUTHOR_DENIED } from "@/lib/subscription/author-access";
import { db } from "@/src/db";
import { authorSites } from "@/src/db/schema";

export type PublishedAuthorSite = {
  userId: string;
  slug: string;
  pageData: AuthorPageData;
  href: string;
  updatedAt: Date;
};

export const getPublishedAuthorSiteBySlug = cache(
  async (slug: string): Promise<PublishedAuthorSite | null> => {
    if (!isAuthorSlug(slug)) return null;

    const [row] = await db
      .select({
        userId: authorSites.userId,
        slug: authorSites.slug,
        pageData: authorSites.pageData,
        updatedAt: authorSites.updatedAt,
      })
      .from(authorSites)
      .where(eq(authorSites.slug, slug))
      .limit(1);

    if (!row) return null;
    const pageData = parseAuthorPageData(row.pageData);
    if (!pageData) return null;

    return {
      userId: row.userId,
      slug: row.slug,
      pageData,
      href: authorSiteHref(row.slug),
      updatedAt: row.updatedAt,
    };
  },
);

export const getOwnedAuthorSite = cache(
  async (userId: string): Promise<PublishedAuthorSite | null> => {
    if (!userId) return null;

    const [row] = await db
      .select({
        userId: authorSites.userId,
        slug: authorSites.slug,
        pageData: authorSites.pageData,
        updatedAt: authorSites.updatedAt,
      })
      .from(authorSites)
      .where(eq(authorSites.userId, userId))
      .limit(1);

    if (!row) return null;
    const pageData = parseAuthorPageData(row.pageData);
    if (!pageData) return null;

    return {
      userId: row.userId,
      slug: row.slug,
      pageData,
      href: authorSiteHref(row.slug),
      updatedAt: row.updatedAt,
    };
  },
);

export async function publishOwnedAuthorSite(pageData: AuthorPageData) {
  const { userId, user } = await requireAuthorWorkspace();
  if (!(await getSubscriberAuthors(userId))) {
    return { ok: false as const, error: SUBSCRIBER_AUTHOR_DENIED };
  }
  const parsed = parseAuthorPageData(pageData);
  if (!parsed) {
    return {
      ok: false as const,
      error: "Não foi possível publicar esta página.",
    };
  }

  const { optimizeAuthorPageImages } = await import(
    "@/lib/author-site/optimize-site-images"
  );
  const optimized = await optimizeAuthorPageImages(parsed);

  const [existing] = await db
    .select({ slug: authorSites.slug })
    .from(authorSites)
    .where(eq(authorSites.userId, userId))
    .limit(1);
  const now = new Date();

  if (existing) {
    await db
      .update(authorSites)
      .set({
        pageData: optimized,
        updatedAt: now,
      })
      .where(eq(authorSites.userId, userId));

    return {
      ok: true as const,
      slug: existing.slug,
      href: authorSiteHref(existing.slug),
    };
  }

  const slug = await allocateAuthorSlug(userId, slugSource(user.name, optimized));
  await db.insert(authorSites).values({
    userId,
    slug,
    pageData: optimized,
    publishedAt: now,
    updatedAt: now,
  });

  return {
    ok: true as const,
    slug,
    href: authorSiteHref(slug),
  };
}

function slugSource(accountName: string | null | undefined, page: AuthorPageData) {
  return (
    accountName?.trim() ||
    page.header.authorName.replace(/\n/g, " ").trim() ||
    page.hero.name.replace(/\n/g, " ").trim() ||
    "autor"
  );
}

async function allocateAuthorSlug(userId: string, name: string) {
  const base = slugifyAuthorName(name);

  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const candidate = authorSlugCandidate(base, attempt);
    const [row] = await db
      .select({ userId: authorSites.userId })
      .from(authorSites)
      .where(eq(authorSites.slug, candidate))
      .limit(1);

    if (!row || row.userId === userId) return candidate;
  }

  return authorSlugCandidate(`${base}-${userId.slice(0, 8).toLowerCase()}`, 1);
}

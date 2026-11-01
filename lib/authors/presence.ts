import { desc, eq, sql } from "drizzle-orm";
import { getOwnedAuthorSite } from "@/lib/author-site/dal";
import { isUserId } from "@/lib/club/limits";
import { clubAuthorHref, clubBannerSrc, clubCoverSrc } from "@/lib/club/paths";
import { getAuthorCommunity } from "@/lib/community/dal";
import { db } from "@/src/db";
import { authorClubCovers, authorClubs, clubFollows, clubPosts } from "@/src/db/schema";

export type AuthorSiteBanner = {
  href: string;
  title: string;
  tagline: string;
  image: string | null;
  background: string;
};

export type AuthorClubPreview = {
  href: string;
  name: string;
  caption: string;
  banner: string | null;
  followerCount: number;
  posts: { id: string; excerpt: string; image: string | null }[];
};

export type AuthorCommunityPreview = {
  href: string;
  name: string;
};

export type AuthorReaderPresence = {
  site: AuthorSiteBanner | null;
  club: AuthorClubPreview | null;
  community: AuthorCommunityPreview | null;
};

export async function getAuthorReaderPresence(
  authorId: string,
): Promise<AuthorReaderPresence> {
  const [site, club, community] = await Promise.all([
    loadSiteBanner(authorId),
    loadClubPreview(authorId),
    getAuthorCommunity(authorId),
  ]);

  return { site, club, community };
}

async function loadSiteBanner(authorId: string): Promise<AuthorSiteBanner | null> {
  const site = await getOwnedAuthorSite(authorId).catch(() => null);
  if (!site) return null;

  const { hero, header, theme, featuredBook } = site.pageData;
  const title = oneLine(header.authorName || hero.name) || "Site do autor";
  const tagline =
    oneLine(hero.title) ||
    oneLine(header.tagline) ||
    oneLine(hero.bio) ||
    "Página pública";

  return {
    href: site.href,
    title,
    tagline: tagline.slice(0, 180),
    image: firstPicture(
      hero.bookCover,
      featuredBook.coverImage,
      hero.authorImage,
    ),
    background: theme.background,
  };
}

async function loadClubPreview(authorId: string): Promise<AuthorClubPreview | null> {
  if (!isUserId(authorId)) return null;

  const [club] = await db
    .select({
      name: authorClubs.name,
      caption: authorClubs.caption,
      hasCover: authorClubs.hasCover,
      coverUpdatedAt: authorClubCovers.updatedAt,
    })
    .from(authorClubs)
    .leftJoin(authorClubCovers, eq(authorClubCovers.userId, authorClubs.userId))
    .where(eq(authorClubs.userId, authorId))
    .limit(1);
  if (!club) return null;

  const [posts, followers] = await Promise.all([
    db
      .select({
        id: clubPosts.id,
        body: clubPosts.body,
        hasCover: clubPosts.hasCover,
        updatedAt: clubPosts.updatedAt,
      })
      .from(clubPosts)
      .where(eq(clubPosts.authorId, authorId))
      .orderBy(desc(clubPosts.createdAt))
      .limit(2),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(clubFollows)
      .where(eq(clubFollows.authorId, authorId)),
  ]);

  const coverUpdatedAt = club.coverUpdatedAt?.toISOString() ?? null;

  return {
    href: clubAuthorHref(authorId),
    name: club.name,
    caption: oneLine(club.caption),
    banner:
      club.hasCover && coverUpdatedAt ? clubBannerSrc(authorId, coverUpdatedAt) : null,
    followerCount: Number(followers[0]?.count ?? 0),
    posts: posts.map((post) => ({
      id: post.id,
      excerpt: excerpt(post.body),
      image: post.hasCover ? clubCoverSrc(post.id, post.updatedAt.toISOString()) : null,
    })),
  };
}

function oneLine(value: string | null | undefined) {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

function excerpt(value: string) {
  const text = oneLine(value);
  if (text.length <= 160) return text;
  return `${text.slice(0, 157).trimEnd()}…`;
}

function firstPicture(...values: string[]) {
  for (const value of values) {
    if (!value || value.length < 12) continue;
    if (
      value.startsWith("data:image/") ||
      value.startsWith("http://") ||
      value.startsWith("https://") ||
      value.startsWith("/")
    ) {
      return value;
    }
  }
  return null;
}

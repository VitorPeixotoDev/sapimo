import { asc, eq } from "drizzle-orm";
import { avatarSrc } from "@/lib/avatar/constants";
import { clubAuthorHref } from "@/lib/club/paths";
import { communityAuthorHref } from "@/lib/community/paths";
import { db } from "@/src/db";
import { authorClubs, authorCommunities, userAvatars, users } from "@/src/db/schema";

export type DirectoryEntry = {
  authorId: string;
  authorName: string;
  authorImage: string | null;
  title: string;
  href: string;
};

export async function listClubDirectory() {
  return listDirectory(authorClubs, clubAuthorHref);
}

export async function listCommunityDirectory() {
  return listDirectory(authorCommunities, communityAuthorHref);
}

async function listDirectory(
  table: typeof authorClubs | typeof authorCommunities,
  hrefFor: (authorId: string) => string,
): Promise<DirectoryEntry[]> {
  const rows = await db
    .select({
      authorId: table.userId,
      title: table.name,
      authorName: users.name,
      image: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
    })
    .from(table)
    .innerJoin(users, eq(users.id, table.userId))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .orderBy(asc(table.name));

  return rows.map((row) => ({
    authorId: row.authorId,
    authorName: row.authorName?.trim() || "Autor",
    authorImage: row.avatarUpdatedAt
      ? avatarSrc(row.authorId, row.avatarUpdatedAt)
      : row.image,
    title: row.title,
    href: hrefFor(row.authorId),
  }));
}

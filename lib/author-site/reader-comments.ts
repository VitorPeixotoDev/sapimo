import { and, desc, eq } from "drizzle-orm";
import { avatarSrc } from "@/lib/avatar/constants";
import { isUserId } from "@/lib/club/limits";
import { db } from "@/src/db";
import {
  tastingChapters,
  tastingComments,
  userAvatars,
  userPreferences,
  users,
} from "@/src/db/schema";

export type ReaderComment = {
  id: string;
  body: string;
  readerName: string;
  readerImage: string | null;
  bookTitle: string;
};

export async function listFeaturedReaderComments(authorId: string): Promise<ReaderComment[]> {
  if (!isUserId(authorId)) return [];

  const rows = await db
    .select({
      id: tastingComments.id,
      body: tastingComments.body,
      readerName: users.name,
      oauthImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      readerId: tastingComments.userId,
      primaryRole: userPreferences.primaryRole,
      bookTitle: tastingChapters.bookTitle,
    })
    .from(tastingComments)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
    .innerJoin(users, eq(users.id, tastingComments.userId))
    .leftJoin(userAvatars, eq(userAvatars.userId, tastingComments.userId))
    .leftJoin(userPreferences, eq(userPreferences.userId, tastingComments.userId))
    .where(
      and(eq(tastingChapters.authorId, authorId), eq(tastingComments.featuredOnSite, true)),
    )
    .orderBy(desc(tastingComments.createdAt));

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    readerName: row.readerName?.trim() || (row.primaryRole === "author" ? "Autor" : "Leitor"),
    readerImage: row.avatarUpdatedAt
      ? avatarSrc(row.readerId, row.avatarUpdatedAt)
      : row.oauthImage,
    bookTitle: row.bookTitle,
  }));
}

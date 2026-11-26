import { cache } from "react";
import { eq } from "drizzle-orm";
import { avatarSrc } from "@/lib/avatar/constants";
import { listAuthorTastingChapters } from "@/lib/tasting/dal";
import type { TastingListItem } from "@/lib/tasting/types";
import { db } from "@/src/db";
import {
  userAvatars,
  userPreferences,
  users,
  type PrimaryRole,
} from "@/src/db/schema";

export type PublicAuthor = {
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  primaryRole: PrimaryRole | null;
  favoriteGenres: string[];
  tastings: TastingListItem[];
};

export const getPublicAuthor = cache(
  async (authorId: string): Promise<PublicAuthor | null> => {
    if (!authorId) return null;

    const [row] = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        oauthImage: users.image,
        avatarUpdatedAt: userAvatars.updatedAt,
        primaryRole: userPreferences.primaryRole,
        favoriteGenres: userPreferences.favoriteGenres,
        completed: userPreferences.onboardingCompleted,
      })
      .from(users)
      .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
      .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
      .where(eq(users.id, authorId))
      .limit(1);

    if (!row) return null;

    const tastings = await listAuthorTastingChapters(authorId);
    const image = row.avatarUpdatedAt
      ? avatarSrc(row.id, row.avatarUpdatedAt)
      : row.oauthImage;

    return {
      id: row.id,
      name:
        row.name?.trim() ||
        (row.completed && row.primaryRole === "author" ? "Autor" : "Leitor"),
      username: row.username,
      image,
      primaryRole: row.completed ? row.primaryRole : null,
      favoriteGenres: row.completed ? (row.favoriteGenres ?? []) : [],
      tastings,
    };
  },
);

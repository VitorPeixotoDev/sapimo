import { eq } from "drizzle-orm";
import { isUserId } from "@/lib/club/limits";
import { normalizeClubName } from "@/lib/club/text";
import { communityAuthorHref } from "@/lib/community/paths";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import { db } from "@/src/db";
import { authorCommunities } from "@/src/db/schema";

export async function getAuthorCommunity(authorId: string) {
  if (!isUserId(authorId)) return null;

  const [row] = await db
    .select({ name: authorCommunities.name })
    .from(authorCommunities)
    .where(eq(authorCommunities.userId, authorId))
    .limit(1);

  if (!row) return null;
  return { name: row.name, href: communityAuthorHref(authorId) };
}

export async function createOwnedCommunity(name: string) {
  const viewer = await requireAuthorWorkspace();
  const normalized = normalizeClubName(name);
  if (normalized.length < 2) {
    return { ok: false as const, error: "Dê um nome à comunidade." };
  }

  const existing = await getAuthorCommunity(viewer.userId);
  if (existing) {
    return { ok: false as const, error: "Você já tem uma comunidade." };
  }

  await db.insert(authorCommunities).values({
    userId: viewer.userId,
    name: normalized,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return { ok: true as const, name: normalized, href: communityAuthorHref(viewer.userId) };
}

import { cache } from "react";
import { eq } from "drizzle-orm";
import { avatarSrc } from "@/lib/avatar/constants";
import { parseAvatarBytes } from "@/lib/avatar/validate";
import { db } from "@/src/db";
import { userAvatars } from "@/src/db/schema";

export const getAvatarStamp = cache(async (userId: string) => {
  const [row] = await db
    .select({ updatedAt: userAvatars.updatedAt })
    .from(userAvatars)
    .where(eq(userAvatars.userId, userId))
    .limit(1);

  return row?.updatedAt ?? null;
});

export async function getAvatarRecord(userId: string) {
  const [row] = await db
    .select({
      bytes: userAvatars.bytes,
      mime: userAvatars.mime,
      updatedAt: userAvatars.updatedAt,
    })
    .from(userAvatars)
    .where(eq(userAvatars.userId, userId))
    .limit(1);

  return row ?? null;
}

export async function saveUserAvatar(userId: string, bytes: Uint8Array) {
  const parsed = parseAvatarBytes(bytes);
  if ("error" in parsed) return parsed;

  await db
    .insert(userAvatars)
    .values({
      userId,
      bytes: parsed.bytes,
      mime: parsed.mime,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userAvatars.userId,
      set: {
        bytes: parsed.bytes,
        mime: parsed.mime,
        updatedAt: new Date(),
      },
    });

  return { ok: true as const };
}

export async function deleteUserAvatar(userId: string) {
  await db.delete(userAvatars).where(eq(userAvatars.userId, userId));
}

export async function resolveUserImage(
  userId: string,
  fallback: string | null | undefined,
) {
  const stamp = await getAvatarStamp(userId);
  if (!stamp) return fallback ?? null;
  return avatarSrc(userId, stamp);
}

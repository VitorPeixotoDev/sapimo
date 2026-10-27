import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/src/db";
import { readerMayReadTasting } from "@/lib/tasting/access";
import { librarySaves, tastingChapters } from "@/src/db/schema";

async function requireUserId() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  return userId;
}

export async function toggleOwnedLibrarySave(chapterId: string) {
  const userId = await requireUserId();
  if (!chapterId) {
    return { ok: false as const, saved: false, error: "Texto inválido." };
  }

  const [tasting] = await db
    .select({
      chapterId: tastingChapters.chapterId,
      authorId: tastingChapters.authorId,
      audience: tastingChapters.audience,
      status: tastingChapters.status,
    })
    .from(tastingChapters)
    .where(eq(tastingChapters.chapterId, chapterId))
    .limit(1);

  if (!tasting) {
    return {
      ok: false as const,
      saved: false,
      error: "Este trecho não está mais disponível.",
    };
  }

  const [existing] = await db
    .select({ chapterId: librarySaves.chapterId })
    .from(librarySaves)
    .where(
      and(eq(librarySaves.userId, userId), eq(librarySaves.chapterId, chapterId)),
    )
    .limit(1);

  const readable =
    tasting.status === "active" && (await readerMayReadTasting(tasting, userId));

  if (!readable && !existing) {
    return {
      ok: false as const,
      saved: false,
      error: "Este trecho não está em degustação.",
    };
  }

  if (existing) {
    await db
      .delete(librarySaves)
      .where(
        and(
          eq(librarySaves.userId, userId),
          eq(librarySaves.chapterId, chapterId),
        ),
      );
    return { ok: true as const, saved: false, authorId: tasting.authorId };
  }

  await db.insert(librarySaves).values({
    userId,
    chapterId,
    createdAt: new Date(),
  });

  return { ok: true as const, saved: true, authorId: tasting.authorId };
}

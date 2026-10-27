import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/src/db";
import { betaReaderInvites, tastingBetaGrants } from "@/src/db/schema";
import {
  tastingReleaseShapeIssue,
  uniqueReaderIds,
  type TastingRelease,
} from "@/lib/tasting/audience";

export async function readerMayReadTasting(
  tasting: { chapterId: string; authorId: string; audience: string },
  userId: string,
) {
  if (tasting.audience !== "beta") return true;
  if (tasting.authorId === userId) return true;

  const [grant] = await db
    .select({ chapterId: tastingBetaGrants.chapterId })
    .from(tastingBetaGrants)
    .innerJoin(
      betaReaderInvites,
      and(
        eq(betaReaderInvites.authorId, tasting.authorId),
        eq(betaReaderInvites.readerId, userId),
        eq(betaReaderInvites.status, "accepted"),
      ),
    )
    .where(
      and(
        eq(tastingBetaGrants.chapterId, tasting.chapterId),
        eq(tastingBetaGrants.readerId, userId),
      ),
    )
    .limit(1);

  return Boolean(grant);
}

export async function resolveTastingRelease(
  authorId: string,
  release: TastingRelease,
): Promise<{ ok: true; release: TastingRelease } | { ok: false; error: string }> {
  const shape = tastingReleaseShapeIssue(release);
  if (shape) return { ok: false, error: shape };
  if (release.audience === "public") return { ok: true, release };

  const readerIds = uniqueReaderIds(release.readerIds);
  const rows = await db
    .select({ readerId: betaReaderInvites.readerId })
    .from(betaReaderInvites)
    .where(
      and(
        eq(betaReaderInvites.authorId, authorId),
        eq(betaReaderInvites.status, "accepted"),
        inArray(betaReaderInvites.readerId, readerIds),
      ),
    );

  if (rows.length !== readerIds.length) {
    return {
      ok: false,
      error: "Só leitores beta confirmados podem receber este texto.",
    };
  }

  return { ok: true, release: { audience: "beta", readerIds } };
}

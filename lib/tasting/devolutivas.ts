import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { JSONContent } from "@tiptap/react";
import { auth } from "@/auth";
import { avatarSrc } from "@/lib/avatar/constants";
import { contentToParagraphs } from "@/lib/tasting/content";
import { db } from "@/src/db";
import {
  betaFeedbackDismissals,
  betaReaderInvites,
  documents,
  tastingBetaGrants,
  tastingChapters,
  tastingComments,
  userAvatars,
  users,
} from "@/src/db/schema";

export type DevolutivaReader = {
  userId: string;
  name: string;
  image: string | null;
};

export type DevolutivaChapter = {
  chapterId: string;
  title: string;
  paragraphs: string[];
};

export type DevolutivaComment = {
  id: string;
  chapterId: string;
  userId: string;
  readerName: string;
  readerImage: string | null;
  body: string;
  quote: string | null;
  paragraphIndex: number | null;
  startOffset: number | null;
  endOffset: number | null;
  createdAt: string;
  ignored: boolean;
};

export type ManuscriptDevolutivas = {
  readers: DevolutivaReader[];
  chapters: DevolutivaChapter[];
  comments: DevolutivaComment[];
};

export const EMPTY_DEVOLUTIVAS: ManuscriptDevolutivas = {
  readers: [],
  chapters: [],
  comments: [],
};

export async function getOwnedManuscriptDevolutivas(
  manuscriptId: string,
): Promise<ManuscriptDevolutivas> {
  const userId = await currentUserId();
  if (!userId || !manuscriptId) return EMPTY_DEVOLUTIVAS;

  const [owned] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .limit(1);
  if (!owned) return EMPTY_DEVOLUTIVAS;

  const chapterRows = await db
    .select({
      chapterId: tastingChapters.chapterId,
      title: tastingChapters.chapterTitle,
      content: tastingChapters.content,
    })
    .from(tastingChapters)
    .where(
      and(
        eq(tastingChapters.manuscriptId, manuscriptId),
        eq(tastingChapters.authorId, userId),
      ),
    )
    .orderBy(asc(tastingChapters.createdAt));

  const chapters: DevolutivaChapter[] = chapterRows.map((row) => ({
    chapterId: row.chapterId,
    title: row.title,
    paragraphs: contentToParagraphs(asContent(row.content)),
  }));
  const chapterIds = chapters.map((chapter) => chapter.chapterId);
  if (chapterIds.length === 0) return EMPTY_DEVOLUTIVAS;

  const [commentRows, grantRows] = await Promise.all([
    db
      .select({
        id: tastingComments.id,
        chapterId: tastingComments.chapterId,
        userId: tastingComments.userId,
        body: tastingComments.body,
        quote: tastingComments.quote,
        paragraphIndex: tastingComments.paragraphIndex,
        startOffset: tastingComments.startOffset,
        endOffset: tastingComments.endOffset,
        createdAt: tastingComments.createdAt,
        name: users.name,
        oauthImage: users.image,
        avatarUpdatedAt: userAvatars.updatedAt,
        dismissedAt: betaFeedbackDismissals.createdAt,
      })
      .from(tastingComments)
      .innerJoin(users, eq(users.id, tastingComments.userId))
      .innerJoin(
        betaReaderInvites,
        and(
          eq(betaReaderInvites.authorId, userId),
          eq(betaReaderInvites.readerId, tastingComments.userId),
          eq(betaReaderInvites.status, "accepted"),
        ),
      )
      .leftJoin(userAvatars, eq(userAvatars.userId, tastingComments.userId))
      .leftJoin(
        betaFeedbackDismissals,
        and(
          eq(betaFeedbackDismissals.commentId, tastingComments.id),
          eq(betaFeedbackDismissals.authorId, userId),
        ),
      )
      .where(inArray(tastingComments.chapterId, chapterIds))
      .orderBy(desc(tastingComments.createdAt)),
    db
      .select({
        userId: users.id,
        name: users.name,
        oauthImage: users.image,
        avatarUpdatedAt: userAvatars.updatedAt,
      })
      .from(tastingBetaGrants)
      .innerJoin(users, eq(users.id, tastingBetaGrants.readerId))
      .innerJoin(
        betaReaderInvites,
        and(
          eq(betaReaderInvites.authorId, userId),
          eq(betaReaderInvites.readerId, tastingBetaGrants.readerId),
          eq(betaReaderInvites.status, "accepted"),
        ),
      )
      .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
      .where(inArray(tastingBetaGrants.chapterId, chapterIds)),
  ]);

  const comments: DevolutivaComment[] = commentRows.map((row) => ({
    id: row.id,
    chapterId: row.chapterId,
    userId: row.userId,
    readerName: displayName(row.name),
    readerImage: readerImage(row.userId, row.avatarUpdatedAt, row.oauthImage),
    body: row.body,
    quote: row.quote,
    paragraphIndex: row.paragraphIndex,
    startOffset: row.startOffset,
    endOffset: row.endOffset,
    createdAt: row.createdAt.toISOString(),
    ignored: row.dismissedAt != null,
  }));

  const readers = new Map<string, DevolutivaReader>();
  for (const row of grantRows) {
    readers.set(row.userId, {
      userId: row.userId,
      name: displayName(row.name),
      image: readerImage(row.userId, row.avatarUpdatedAt, row.oauthImage),
    });
  }
  for (const comment of comments) {
    if (readers.has(comment.userId)) continue;
    readers.set(comment.userId, {
      userId: comment.userId,
      name: comment.readerName,
      image: comment.readerImage,
    });
  }

  return {
    readers: [...readers.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    chapters,
    comments,
  };
}

export async function setOwnedBetaFeedbackIgnored(commentId: string, ignored: boolean) {
  const userId = await currentUserId();
  if (!userId) return { ok: false as const, error: "Entre para organizar a devolutiva." };
  if (!commentId) return { ok: false as const, error: "Comentário inválido." };

  const [row] = await db
    .select({ authorId: tastingChapters.authorId })
    .from(tastingComments)
    .innerJoin(tastingChapters, eq(tastingChapters.chapterId, tastingComments.chapterId))
    .where(eq(tastingComments.id, commentId))
    .limit(1);
  if (!row || row.authorId !== userId) {
    return { ok: false as const, error: "Este comentário não está neste texto." };
  }

  if (ignored) {
    await db
      .insert(betaFeedbackDismissals)
      .values({ commentId, authorId: userId })
      .onConflictDoNothing();
  } else {
    await db
      .delete(betaFeedbackDismissals)
      .where(
        and(
          eq(betaFeedbackDismissals.commentId, commentId),
          eq(betaFeedbackDismissals.authorId, userId),
        ),
      );
  }

  return { ok: true as const };
}

function asContent(value: unknown): JSONContent {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { type: "doc", content: [] };
  }
  return value as JSONContent;
}

function displayName(name: string | null) {
  const trimmed = name?.trim();
  return trimmed || "Leitor";
}

function readerImage(
  userId: string,
  avatarUpdatedAt: Date | null,
  oauthImage: string | null,
) {
  if (avatarUpdatedAt) return avatarSrc(userId, avatarUpdatedAt);
  return oauthImage;
}

async function currentUserId() {
  const session = await auth();
  return session?.user?.id ?? null;
}

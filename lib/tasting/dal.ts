import { cache } from "react";
import type { JSONContent } from "@tiptap/react";
import { and, desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/types";
import {
  collectDocumentTitles,
  sanitizeStructure,
} from "@/lib/manuscript";
import {
  MAX_TASTING_WORDS,
  TASTING_EXCERPT_WORDS,
} from "@/lib/tasting/constants";
import {
  contentToParagraphs,
  tastingExcerptFromContent,
  truncateJsonContent,
} from "@/lib/tasting/content";
import type { TastingChapter, TastingListItem } from "@/lib/tasting/types";
import { db } from "@/src/db";
import {
  chapters,
  documents,
  tastingChapters,
  users,
} from "@/src/db/schema";
import type { ManuscriptStructure } from "@/lib/manuscript/types";

const FALLBACK_AUTHOR = "Autor";

async function requireUserId() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  return userId;
}

function asJSONContent(value: unknown): JSONContent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as JSONContent;
  if (typeof candidate.type !== "string") return null;
  try {
    return JSON.parse(JSON.stringify(candidate)) as JSONContent;
  } catch {
    return null;
  }
}

function toIso(value: Date) {
  return value.toISOString();
}

function displayAuthorName(name: string | null | undefined, stored?: string) {
  const current = name?.trim();
  if (current) return current;
  const fallback = stored?.trim();
  if (fallback) return fallback;
  return FALLBACK_AUTHOR;
}

export async function listTastingChapterIds(manuscriptId: string) {
  if (!manuscriptId) return [];

  const rows = await db
    .select({ chapterId: tastingChapters.chapterId })
    .from(tastingChapters)
    .where(eq(tastingChapters.manuscriptId, manuscriptId));

  return rows.map((row) => row.chapterId);
}

export const listPublicTastingChapters = cache(
  async (): Promise<TastingListItem[]> => {
    await requireUserId();

    const rows = await db
      .select({
        chapterId: tastingChapters.chapterId,
        bookTitle: tastingChapters.bookTitle,
        chapterTitle: tastingChapters.chapterTitle,
        storedAuthorName: tastingChapters.authorName,
        authorName: users.name,
        excerpt: tastingChapters.excerpt,
        wordCount: tastingChapters.wordCount,
        truncated: tastingChapters.truncated,
        updatedAt: tastingChapters.updatedAt,
      })
      .from(tastingChapters)
      .innerJoin(users, eq(users.id, tastingChapters.authorId))
      .orderBy(desc(tastingChapters.updatedAt));

    return rows.map((row) => ({
      chapterId: row.chapterId,
      bookTitle: row.bookTitle,
      chapterTitle: row.chapterTitle,
      authorName: displayAuthorName(row.authorName, row.storedAuthorName),
      excerpt: row.excerpt,
      wordCount: row.wordCount,
      truncated: row.truncated,
      updatedAt: toIso(row.updatedAt),
    }));
  },
);

export async function getPublicTastingChapter(
  chapterId: string,
): Promise<TastingChapter | null> {
  await requireUserId();
  if (!chapterId) return null;

  const [row] = await db
    .select({
      chapterId: tastingChapters.chapterId,
      bookTitle: tastingChapters.bookTitle,
      chapterTitle: tastingChapters.chapterTitle,
      storedAuthorName: tastingChapters.authorName,
      authorName: users.name,
      excerpt: tastingChapters.excerpt,
      wordCount: tastingChapters.wordCount,
      truncated: tastingChapters.truncated,
      updatedAt: tastingChapters.updatedAt,
      content: tastingChapters.content,
    })
    .from(tastingChapters)
    .innerJoin(users, eq(users.id, tastingChapters.authorId))
    .where(eq(tastingChapters.chapterId, chapterId))
    .limit(1);

  if (!row) return null;

  const content = asJSONContent(row.content) ?? EMPTY_DOCUMENT_CONTENT;
  const paragraphs = contentToParagraphs(content);

  return {
    chapterId: row.chapterId,
    bookTitle: row.bookTitle,
    chapterTitle: row.chapterTitle,
    authorName: displayAuthorName(row.authorName, row.storedAuthorName),
    excerpt: row.excerpt,
    wordCount: row.wordCount,
    truncated: row.truncated,
    updatedAt: toIso(row.updatedAt),
    paragraphs: paragraphs.length > 0 ? paragraphs : [row.excerpt].filter(Boolean),
  };
}

export async function setOwnedChapterTasting(
  chapterId: string,
  available: boolean,
): Promise<{ ok: boolean; tasting: boolean; error?: string; truncated?: boolean }> {
  const userId = await requireUserId();
  if (!chapterId) return { ok: false, tasting: false, error: "Capítulo inválido." };

  const [owned] = await db
    .select({
      id: chapters.id,
      content: chapters.content,
    })
    .from(chapters)
    .innerJoin(documents, eq(documents.id, chapters.manuscriptId))
    .where(and(eq(chapters.id, chapterId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) return { ok: false, tasting: false, error: "Capítulo não encontrado." };

  if (!available) {
    await db
      .delete(tastingChapters)
      .where(eq(tastingChapters.chapterId, chapterId));
    return { ok: true, tasting: false };
  }

  const content = asJSONContent(owned.content) ?? EMPTY_DOCUMENT_CONTENT;
  const written = await writeTastingSnapshot(chapterId, content);
  if (!written.ok) {
    return {
      ok: false,
      tasting: false,
      error:
        written.error ??
        "Este capítulo ainda não tem texto para disponibilizar.",
    };
  }

  return { ok: true, tasting: true, truncated: written.truncated };
}

export async function refreshPublishedTasting(
  chapterId: string,
  content: JSONContent,
) {
  const [existing] = await db
    .select({ chapterId: tastingChapters.chapterId })
    .from(tastingChapters)
    .where(eq(tastingChapters.chapterId, chapterId))
    .limit(1);

  if (!existing) return;

  const written = await writeTastingSnapshot(chapterId, content);
  if (!written.ok) {
    await db
      .delete(tastingChapters)
      .where(eq(tastingChapters.chapterId, chapterId));
  }
}

export async function syncTastingMetadata(
  manuscriptId: string,
  patch: { bookTitle?: string; structure?: ManuscriptStructure },
) {
  const rows = await db
    .select({ chapterId: tastingChapters.chapterId })
    .from(tastingChapters)
    .where(eq(tastingChapters.manuscriptId, manuscriptId));

  if (rows.length === 0) return;

  const titles = patch.structure
    ? collectDocumentTitles(patch.structure.nodes)
    : null;
  const now = new Date();

  for (const row of rows) {
    const chapterTitle = titles?.get(row.chapterId);
    if (patch.bookTitle === undefined && !chapterTitle) continue;

    await db
      .update(tastingChapters)
      .set({
        ...(patch.bookTitle !== undefined ? { bookTitle: patch.bookTitle } : {}),
        ...(chapterTitle ? { chapterTitle } : {}),
        updatedAt: now,
      })
      .where(eq(tastingChapters.chapterId, row.chapterId));
  }
}

async function writeTastingSnapshot(
  chapterId: string,
  content: JSONContent,
): Promise<{ ok: boolean; truncated?: boolean; error?: string }> {
  const [row] = await db
    .select({
      chapterId: chapters.id,
      manuscriptId: chapters.manuscriptId,
      bookTitle: documents.title,
      structure: documents.structure,
      authorId: documents.userId,
      authorName: users.name,
    })
    .from(chapters)
    .innerJoin(documents, eq(documents.id, chapters.manuscriptId))
    .innerJoin(users, eq(users.id, documents.userId))
    .where(eq(chapters.id, chapterId))
    .limit(1);

  if (!row) return { ok: false, error: "Capítulo não encontrado." };

  const { content: capped, wordCount, truncated } = truncateJsonContent(
    content,
    MAX_TASTING_WORDS,
  );

  if (wordCount <= 0) {
    return {
      ok: false,
      error: "Este capítulo ainda não tem texto para disponibilizar.",
    };
  }

  const structure = sanitizeStructure(row.structure);
  const titles = collectDocumentTitles(structure?.nodes ?? []);
  const chapterTitle = titles.get(chapterId) ?? "Sem título";
  const authorName = displayAuthorName(row.authorName);
  const excerpt = tastingExcerptFromContent(capped, TASTING_EXCERPT_WORDS);
  const now = new Date();

  await db
    .insert(tastingChapters)
    .values({
      chapterId: row.chapterId,
      manuscriptId: row.manuscriptId,
      authorId: row.authorId,
      bookTitle: row.bookTitle,
      chapterTitle,
      authorName,
      content: capped,
      excerpt,
      wordCount,
      truncated,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: tastingChapters.chapterId,
      set: {
        bookTitle: row.bookTitle,
        chapterTitle,
        authorName,
        content: capped,
        excerpt,
        wordCount,
        truncated,
        updatedAt: now,
      },
    });

  return { ok: true, truncated };
}

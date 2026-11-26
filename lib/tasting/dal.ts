import { cache } from "react";
import type { JSONContent } from "@tiptap/react";
import { and, asc, desc, eq, exists, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { avatarSrc } from "@/lib/avatar/constants";
import { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/types";
import { countWords, extractCountableText } from "@/lib/editor/text";
import {
  collectDocumentIds,
  collectNodeTitles,
  displayFolderTitle,
  findFolderById,
  findParentFolder,
  sanitizeStructure,
} from "@/lib/manuscript";
import {
  MAX_TASTING_FINAL_COMMENT,
  MAX_TASTING_PASSAGE_COMMENT,
  MAX_TASTING_WORDS,
  TASTING_EXCERPT_WORDS,
  tastingBundleChapterId,
  tastingPassageChapterId,
} from "@/lib/tasting/constants";
import { readerMayReadTasting, resolveTastingRelease } from "@/lib/tasting/access";
import {
  tastingReleaseShapeIssue,
  type TastingPublishInput,
  type TastingRelease,
} from "@/lib/tasting/audience";
import {
  normalizeTastingSynopsis,
  tastingSynopsisIssue,
} from "@/lib/tasting/synopsis";
import {
  contentToBlocks,
  concatJsonContents,
  tastingExcerptFromContent,
  truncateJsonContent,
} from "@/lib/tasting/content";
import {
  isTastingCirculationStatus,
  type TastingCirculationStatus,
} from "@/lib/tasting/circulation";
import { isTastingRatingScore } from "@/lib/tasting/rating";
import {
  isCreationDefaultBookTitle,
  isUntitledChapterTitle,
  tastingTitleIssue,
} from "@/lib/tasting/titles";
import type { TastingChapter, TastingListItem } from "@/lib/tasting/types";
import { db } from "@/src/db";
import {
  chapters,
  documents,
  librarySaves,
  authorSites,
  betaReaderInvites,
  tastingBetaGrants,
  tastingChapters,
  tastingComments,
  tastingRatings,
  tastingShares,
  tastingViews,
  userAvatars,
  userPreferences,
  users,
} from "@/src/db/schema";
import type {
  ManuscriptStructure,
  ManuscriptStructureFolderNode,
} from "@/lib/manuscript/types";

function asCount(value: number | string | null | undefined) {
  const count = Number(value);
  return Number.isFinite(count) ? count : 0;
}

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

function resolveAuthorImage(
  authorId: string,
  avatarUpdatedAt: Date | null,
  oauthImage: string | null,
) {
  if (avatarUpdatedAt) return avatarSrc(authorId, avatarUpdatedAt);
  return oauthImage;
}

const viewerTastingViews = alias(tastingViews, "viewerTastingViews");

const tastingListSelect = {
  chapterId: tastingChapters.chapterId,
  manuscriptId: tastingChapters.manuscriptId,
  bookTitle: tastingChapters.bookTitle,
  chapterTitle: tastingChapters.chapterTitle,
  authorId: tastingChapters.authorId,
  storedAuthorName: tastingChapters.authorName,
  authorName: users.name,
  authorUsername: users.username,
  oauthImage: users.image,
  avatarUpdatedAt: sql<Date | null>`${userAvatars.updatedAt}`.as(
    "avatarUpdatedAt",
  ),
  excerpt: tastingChapters.excerpt,
  synopsis: tastingChapters.synopsis,
  wordCount: tastingChapters.wordCount,
  truncated: tastingChapters.truncated,
  createdAt: tastingChapters.createdAt,
  updatedAt: tastingChapters.updatedAt,
  savedAt: sql<Date | null>`${librarySaves.createdAt}`.as("savedAt"),
  viewedAt: viewerTastingViews.lastViewedAt,
  templateId: sql<string>`coalesce(${documents.structure}->>'templateId', 'freeform')`.as(
    "templateId",
  ),
  authorFavoriteAuthors: userPreferences.favoriteAuthors,
  authorFavoriteGenres: userPreferences.favoriteGenres,
  authorOnboardingCompleted: userPreferences.onboardingCompleted,
};

function tastingMetrics() {
  const saveCounts = db
    .select({
      chapterId: librarySaves.chapterId,
      saveCount: sql<number>`count(*)::int`.as("saveCount"),
    })
    .from(librarySaves)
    .groupBy(librarySaves.chapterId)
    .as("saveCounts");

  const viewCounts = db
    .select({
      chapterId: tastingViews.chapterId,
      viewCount: sql<number>`count(*)::int`.as("viewCount"),
    })
    .from(tastingViews)
    .groupBy(tastingViews.chapterId)
    .as("viewCounts");

  const commentCounts = db
    .select({
      chapterId: tastingComments.chapterId,
      commentCount: sql<number>`count(*)::int`.as("commentCount"),
    })
    .from(tastingComments)
    .groupBy(tastingComments.chapterId)
    .as("commentCounts");

  const shareCounts = db
    .select({
      chapterId: tastingShares.chapterId,
      shareCount: sql<number>`count(*)::int`.as("shareCount"),
    })
    .from(tastingShares)
    .groupBy(tastingShares.chapterId)
    .as("shareCounts");

  const ratingTallies = db
    .select({
      chapterId: tastingRatings.chapterId,
      score: tastingRatings.score,
      tally: sql<number>`count(*)::int`.as("tally"),
    })
    .from(tastingRatings)
    .groupBy(tastingRatings.chapterId, tastingRatings.score)
    .as("ratingTallies");

  const satisfactionScores = db
    .selectDistinctOn([ratingTallies.chapterId], {
      chapterId: ratingTallies.chapterId,
      score: ratingTallies.score,
    })
    .from(ratingTallies)
    .orderBy(
      asc(ratingTallies.chapterId),
      desc(ratingTallies.tally),
      desc(ratingTallies.score),
    )
    .as("satisfactionScores");

  return { saveCounts, viewCounts, commentCounts, shareCounts, satisfactionScores };
}

function tastingCountSelect(metrics: ReturnType<typeof tastingMetrics>) {
  return {
    saveCount: metrics.saveCounts.saveCount,
    viewCount: metrics.viewCounts.viewCount,
    commentCount: metrics.commentCounts.commentCount,
    shareCount: metrics.shareCounts.shareCount,
    satisfaction: metrics.satisfactionScores.score,
  };
}

type MetricJoin = {
  leftJoin: (table: unknown, on: unknown) => MetricJoin;
};

function joinTastingMetrics<Q>(
  query: Q,
  metrics: ReturnType<typeof tastingMetrics>,
): Q {
  return (query as MetricJoin)
    .leftJoin(
      metrics.saveCounts,
      eq(metrics.saveCounts.chapterId, tastingChapters.chapterId),
    )
    .leftJoin(
      metrics.viewCounts,
      eq(metrics.viewCounts.chapterId, tastingChapters.chapterId),
    )
    .leftJoin(
      metrics.commentCounts,
      eq(metrics.commentCounts.chapterId, tastingChapters.chapterId),
    )
    .leftJoin(
      metrics.shareCounts,
      eq(metrics.shareCounts.chapterId, tastingChapters.chapterId),
    )
    .leftJoin(
      metrics.satisfactionScores,
      eq(metrics.satisfactionScores.chapterId, tastingChapters.chapterId),
    ) as Q;
}

function mapTastingListItem(
  row: {
    chapterId: string;
    manuscriptId: string;
    bookTitle: string;
    chapterTitle: string;
    authorId: string;
    storedAuthorName: string;
    authorName: string | null;
    authorUsername: string | null;
    oauthImage: string | null;
    avatarUpdatedAt: Date | null;
    excerpt: string;
    synopsis: string;
    wordCount: number;
    truncated: boolean;
    createdAt: Date;
    updatedAt: Date;
    savedAt: Date | null;
    viewedAt: Date | null;
    templateId: string | null;
    authorFavoriteAuthors: string[] | null;
    authorFavoriteGenres: string[] | null;
    authorOnboardingCompleted: boolean | null;
    saveCount: number | string | null;
    viewCount: number | string | null;
    commentCount: number | string | null;
    shareCount: number | string | null;
    satisfaction: number | string | null;
  },
  userId: string,
): TastingListItem {
  const prefsReady = Boolean(row.authorOnboardingCompleted);

  return {
    chapterId: row.chapterId,
    manuscriptId: row.manuscriptId,
    bookTitle: row.bookTitle,
    chapterTitle: row.chapterTitle,
    authorId: row.authorId,
    authorName: displayAuthorName(row.authorName, row.storedAuthorName),
    authorUsername: row.authorUsername,
    authorImage: resolveAuthorImage(
      row.authorId,
      row.avatarUpdatedAt,
      row.oauthImage,
    ),
    excerpt: row.excerpt,
    synopsis: row.synopsis,
    wordCount: row.wordCount,
    truncated: row.truncated,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    saved: Boolean(row.savedAt),
    viewed: row.viewedAt != null,
    own: row.authorId === userId,
    templateId: row.templateId?.trim() || "freeform",
    authorFavoriteAuthors: prefsReady ? (row.authorFavoriteAuthors ?? []) : [],
    authorFavoriteGenres: prefsReady ? (row.authorFavoriteGenres ?? []) : [],
    saveCount: asCount(row.saveCount),
    viewCount: asCount(row.viewCount),
    commentCount: asCount(row.commentCount),
    shareCount: asCount(row.shareCount),
    satisfaction: asSatisfaction(row.satisfaction),
  };
}

function asSatisfaction(value: number | string | null | undefined) {
  if (value == null || value === "") return null;
  const score = Number(value);
  return isTastingRatingScore(score) ? score : null;
}

function tastingJoins(userId: string) {
  return {
    users: eq(users.id, tastingChapters.authorId),
    avatars: eq(userAvatars.userId, tastingChapters.authorId),
    saves: and(
      eq(librarySaves.chapterId, tastingChapters.chapterId),
      eq(librarySaves.userId, userId),
    ),
    viewerViews: and(
      eq(viewerTastingViews.chapterId, tastingChapters.chapterId),
      eq(viewerTastingViews.userId, userId),
    ),
    manuscripts: eq(documents.id, tastingChapters.manuscriptId),
    authorPrefs: eq(userPreferences.userId, tastingChapters.authorId),
  };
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
    const userId = await requireUserId();
    const joins = tastingJoins(userId);
    const metrics = tastingMetrics();

    const rows = await joinTastingMetrics(
      db
        .select({ ...tastingListSelect, ...tastingCountSelect(metrics) })
        .from(tastingChapters)
        .innerJoin(users, joins.users)
        .innerJoin(documents, joins.manuscripts)
        .leftJoin(userAvatars, joins.avatars)
        .leftJoin(userPreferences, joins.authorPrefs)
        .leftJoin(librarySaves, joins.saves)
        .leftJoin(viewerTastingViews, joins.viewerViews),
      metrics,
    )
      .where(
        and(
          eq(tastingChapters.status, "active"),
          eq(tastingChapters.audience, "public"),
        ),
      )
      .orderBy(desc(tastingChapters.updatedAt));

    return rows.map((row) => mapTastingListItem(row, userId));
  },
);

export const listBetaTastingChapters = cache(
  async (): Promise<TastingListItem[]> => {
    const userId = await requireUserId();
    const joins = tastingJoins(userId);
    const metrics = tastingMetrics();

    const rows = await joinTastingMetrics(
      db
        .select({ ...tastingListSelect, ...tastingCountSelect(metrics) })
        .from(tastingChapters)
        .innerJoin(users, joins.users)
        .innerJoin(documents, joins.manuscripts)
        .innerJoin(
          tastingBetaGrants,
          and(
            eq(tastingBetaGrants.chapterId, tastingChapters.chapterId),
            eq(tastingBetaGrants.readerId, userId),
          ),
        )
        .innerJoin(
          betaReaderInvites,
          and(
            eq(betaReaderInvites.authorId, tastingChapters.authorId),
            eq(betaReaderInvites.readerId, userId),
            eq(betaReaderInvites.status, "accepted"),
          ),
        )
        .leftJoin(userAvatars, joins.avatars)
        .leftJoin(userPreferences, joins.authorPrefs)
        .leftJoin(librarySaves, joins.saves)
        .leftJoin(viewerTastingViews, joins.viewerViews),
      metrics,
    )
      .where(
        and(
          eq(tastingChapters.status, "active"),
          eq(tastingChapters.audience, "beta"),
        ),
      )
      .orderBy(desc(tastingChapters.updatedAt));

    return rows.map((row) => mapTastingListItem(row, userId));
  },
);

export const listAuthorTastingChapters = cache(
  async (authorId: string): Promise<TastingListItem[]> => {
    const userId = await requireUserId();
    if (!authorId) return [];
    const joins = tastingJoins(userId);
    const metrics = tastingMetrics();

    const rows = await joinTastingMetrics(
      db
        .select({ ...tastingListSelect, ...tastingCountSelect(metrics) })
        .from(tastingChapters)
        .innerJoin(users, joins.users)
        .innerJoin(documents, joins.manuscripts)
        .leftJoin(userAvatars, joins.avatars)
        .leftJoin(userPreferences, joins.authorPrefs)
        .leftJoin(librarySaves, joins.saves)
        .leftJoin(viewerTastingViews, joins.viewerViews),
      metrics,
    )
      .where(
        and(
          eq(tastingChapters.authorId, authorId),
          eq(tastingChapters.status, "active"),
          eq(tastingChapters.audience, "public"),
        ),
      )
      .orderBy(desc(tastingChapters.updatedAt));

    return rows.map((row) => mapTastingListItem(row, userId));
  },
);

export const listSavedTastingChapters = cache(
  async (): Promise<TastingListItem[]> => {
    const userId = await requireUserId();
    const joins = tastingJoins(userId);
    const metrics = tastingMetrics();

    const rows = await joinTastingMetrics(
      db
        .select({ ...tastingListSelect, ...tastingCountSelect(metrics) })
        .from(librarySaves)
        .innerJoin(
          tastingChapters,
          eq(tastingChapters.chapterId, librarySaves.chapterId),
        )
        .innerJoin(users, joins.users)
        .innerJoin(documents, joins.manuscripts)
        .leftJoin(userAvatars, joins.avatars)
        .leftJoin(userPreferences, joins.authorPrefs)
        .leftJoin(viewerTastingViews, joins.viewerViews),
      metrics,
    )
      .where(
        and(
          eq(librarySaves.userId, userId),
          eq(tastingChapters.status, "active"),
          or(
            eq(tastingChapters.audience, "public"),
            and(
              eq(tastingChapters.audience, "beta"),
              exists(
                db
                  .select({ chapterId: tastingBetaGrants.chapterId })
                  .from(tastingBetaGrants)
                  .innerJoin(
                    betaReaderInvites,
                    and(
                      eq(betaReaderInvites.authorId, tastingChapters.authorId),
                      eq(betaReaderInvites.readerId, userId),
                      eq(betaReaderInvites.status, "accepted"),
                    ),
                  )
                  .where(
                    and(
                      eq(tastingBetaGrants.chapterId, tastingChapters.chapterId),
                      eq(tastingBetaGrants.readerId, userId),
                    ),
                  ),
              ),
            ),
          ),
        ),
      )
      .orderBy(desc(librarySaves.createdAt));

    return rows.map((row) => mapTastingListItem(row, userId));
  },
);

export async function getPublicTastingChapter(
  chapterId: string,
): Promise<TastingChapter | null> {
  const userId = await requireUserId();
  if (!chapterId) return null;
  const joins = tastingJoins(userId);
  const metrics = tastingMetrics();

  const [[row], comments, rating] = await Promise.all([
    joinTastingMetrics(
      db
        .select({
          ...tastingListSelect,
          ...tastingCountSelect(metrics),
          content: tastingChapters.content,
          audience: tastingChapters.audience,
        })
        .from(tastingChapters)
        .innerJoin(users, joins.users)
        .innerJoin(documents, joins.manuscripts)
        .leftJoin(userAvatars, joins.avatars)
        .leftJoin(userPreferences, joins.authorPrefs)
        .leftJoin(librarySaves, joins.saves)
        .leftJoin(viewerTastingViews, joins.viewerViews),
      metrics,
    )
      .where(
        and(
          eq(tastingChapters.chapterId, chapterId),
          eq(tastingChapters.status, "active"),
        ),
      )
      .limit(1),
    listTastingComments(chapterId, userId),
    getTastingRating(chapterId, userId),
  ]);

  if (!row) return null;
  if (!(await readerMayReadTasting(row, userId))) return null;

  const content = asJSONContent(row.content) ?? EMPTY_DOCUMENT_CONTENT;
  const blocks = contentToBlocks(content);
  const hasText = blocks.some((block) => block.text.trim().length > 0);
  const item = mapTastingListItem(row, userId);
  const paragraphs = hasText
    ? blocks.map((block) => block.text)
    : [row.excerpt].filter(Boolean);

  return {
    ...item,
    paragraphs,
    formatting: hasText
      ? blocks.map((block) => block.runs)
      : paragraphs.map((text) => [{ text, bold: false, fontSize: null }]),
    comments,
    rating,
  };
}

export async function recordTastingView(chapterId: string) {
  const userId = await requireUserId();
  if (!chapterId) return false;

  const [tasting] = await db
    .select({
      chapterId: tastingChapters.chapterId,
      authorId: tastingChapters.authorId,
      audience: tastingChapters.audience,
    })
    .from(tastingChapters)
    .where(
      and(
        eq(tastingChapters.chapterId, chapterId),
        eq(tastingChapters.status, "active"),
      ),
    )
    .limit(1);
  if (!tasting || !(await readerMayReadTasting(tasting, userId))) return false;

  const now = new Date();
  await db
    .insert(tastingViews)
    .values({
      userId,
      chapterId,
      count: 1,
      lastViewedAt: now,
    })
    .onConflictDoUpdate({
      target: [tastingViews.userId, tastingViews.chapterId],
      set: {
        lastViewedAt: now,
      },
    });
  return true;
}

export async function recordTastingShare(chapterId: string) {
  const userId = await requireUserId();
  if (!chapterId) {
    return { ok: false as const, error: "Texto inválido." };
  }

  const [tasting] = await db
    .select({
      chapterId: tastingChapters.chapterId,
      authorId: tastingChapters.authorId,
      audience: tastingChapters.audience,
    })
    .from(tastingChapters)
    .where(
      and(
        eq(tastingChapters.chapterId, chapterId),
        eq(tastingChapters.status, "active"),
      ),
    )
    .limit(1);

  if (!tasting || !(await readerMayReadTasting(tasting, userId))) {
    return { ok: false as const, error: "Este trecho não está mais disponível." };
  }

  const [share] = await db
    .insert(tastingShares)
    .values({
      chapterId,
      userId,
      createdAt: new Date(),
    })
    .returning({ id: tastingShares.id });

  if (!share) {
    return { ok: false as const, error: "Não foi possível registrar o compartilhamento." };
  }

  return { ok: true as const, id: share.id, authorId: tasting.authorId };
}

export async function addTastingComment(
  chapterId: string,
  body: string,
  quote?: {
    quote: string;
    paragraphIndex: number;
    startOffset: number;
    endOffset: number;
  },
) {
  const userId = await requireUserId();
  const anchor = sanitizeQuoteAnchor(quote);
  const text = body
    .trim()
    .slice(0, anchor ? MAX_TASTING_PASSAGE_COMMENT : MAX_TASTING_FINAL_COMMENT);

  if (!chapterId) {
    return { ok: false as const, error: "Texto inválido." };
  }

  if (text.length < 2) {
    return { ok: false as const, error: "Escreva um comentário um pouco mais longo." };
  }

  const [tasting] = await db
    .select({
      chapterId: tastingChapters.chapterId,
      authorId: tastingChapters.authorId,
      audience: tastingChapters.audience,
    })
    .from(tastingChapters)
    .where(
      and(
        eq(tastingChapters.chapterId, chapterId),
        eq(tastingChapters.status, "active"),
      ),
    )
    .limit(1);

  if (!tasting || !(await readerMayReadTasting(tasting, userId))) {
    return { ok: false as const, error: "Este trecho não está mais disponível." };
  }

  const [comment] = await db
    .insert(tastingComments)
    .values({
      chapterId,
      userId,
      body: text,
      quote: anchor?.quote ?? null,
      paragraphIndex: anchor?.paragraphIndex ?? null,
      startOffset: anchor?.startOffset ?? null,
      endOffset: anchor?.endOffset ?? null,
      createdAt: new Date(),
    })
    .returning({ id: tastingComments.id });

  if (!comment) {
    return { ok: false as const, error: "Não foi possível comentar." };
  }

  return { ok: true as const, id: comment.id };
}

async function loadOwnedTastingComment(commentId: string, userId: string) {
  const [row] = await db
    .select({
      id: tastingComments.id,
      quote: tastingComments.quote,
      featuredOnSite: tastingComments.featuredOnSite,
      authorId: tastingChapters.authorId,
      siteSlug: authorSites.slug,
    })
    .from(tastingComments)
    .innerJoin(
      tastingChapters,
      eq(tastingChapters.chapterId, tastingComments.chapterId),
    )
    .leftJoin(authorSites, eq(authorSites.userId, tastingChapters.authorId))
    .where(
      and(eq(tastingComments.id, commentId), eq(tastingComments.userId, userId)),
    )
    .limit(1);

  return row ?? null;
}

export async function updateOwnedTastingComment(commentId: string, body: string) {
  const userId = await requireUserId();
  if (!commentId) {
    return { ok: false as const, error: "Comentário inválido." };
  }

  const existing = await loadOwnedTastingComment(commentId, userId);
  if (!existing) {
    return { ok: false as const, error: "Você só pode editar o próprio comentário." };
  }

  const text = body
    .trim()
    .slice(0, existing.quote ? MAX_TASTING_PASSAGE_COMMENT : MAX_TASTING_FINAL_COMMENT);
  if (text.length < 2) {
    return { ok: false as const, error: "Escreva um comentário um pouco mais longo." };
  }

  const [updated] = await db
    .update(tastingComments)
    .set({ body: text })
    .where(
      and(eq(tastingComments.id, commentId), eq(tastingComments.userId, userId)),
    )
    .returning({ id: tastingComments.id });

  if (!updated) {
    return { ok: false as const, error: "Você só pode editar o próprio comentário." };
  }

  return {
    ok: true as const,
    body: text,
    authorId: existing.authorId,
    featured: existing.featuredOnSite,
    siteSlug: existing.siteSlug,
  };
}

export async function deleteOwnedTastingComment(commentId: string) {
  const userId = await requireUserId();
  if (!commentId) {
    return { ok: false as const, error: "Comentário inválido." };
  }

  const existing = await loadOwnedTastingComment(commentId, userId);
  if (!existing) {
    return { ok: false as const, error: "Você só pode excluir o próprio comentário." };
  }

  const [removed] = await db
    .delete(tastingComments)
    .where(
      and(eq(tastingComments.id, commentId), eq(tastingComments.userId, userId)),
    )
    .returning({ id: tastingComments.id });

  if (!removed) {
    return { ok: false as const, error: "Você só pode excluir o próprio comentário." };
  }

  return {
    ok: true as const,
    authorId: existing.authorId,
    featured: existing.featuredOnSite,
    siteSlug: existing.siteSlug,
  };
}

function sanitizeQuoteAnchor(quote?: {
  quote: string;
  paragraphIndex: number;
  startOffset: number;
  endOffset: number;
}) {
  if (!quote) return null;
  const text = quote.quote.replace(/\s+/g, " ").trim().slice(0, 800);
  if (text.length < 4) return null;
  if (
    !Number.isInteger(quote.paragraphIndex) ||
    quote.paragraphIndex < 0 ||
    !Number.isInteger(quote.startOffset) ||
    !Number.isInteger(quote.endOffset) ||
    quote.startOffset < 0 ||
    quote.endOffset <= quote.startOffset
  ) {
    return null;
  }
  return {
    quote: text,
    paragraphIndex: quote.paragraphIndex,
    startOffset: quote.startOffset,
    endOffset: quote.endOffset,
  };
}

async function listTastingComments(chapterId: string, userId: string) {
  const rows = await db
    .select({
      id: tastingComments.id,
      body: tastingComments.body,
      quote: tastingComments.quote,
      paragraphIndex: tastingComments.paragraphIndex,
      startOffset: tastingComments.startOffset,
      endOffset: tastingComments.endOffset,
      createdAt: tastingComments.createdAt,
      authorName: users.name,
      oauthImage: users.image,
      avatarUpdatedAt: sql<Date | null>`${userAvatars.updatedAt}`.as(
        "avatarUpdatedAt",
      ),
      authorId: tastingComments.userId,
      primaryRole: userPreferences.primaryRole,
    })
    .from(tastingComments)
    .innerJoin(users, eq(users.id, tastingComments.userId))
    .leftJoin(userAvatars, eq(userAvatars.userId, tastingComments.userId))
    .leftJoin(userPreferences, eq(userPreferences.userId, tastingComments.userId))
    .where(eq(tastingComments.chapterId, chapterId))
    .orderBy(desc(tastingComments.createdAt))
    .limit(20);

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    quote: row.quote,
    paragraphIndex: row.paragraphIndex,
    startOffset: row.startOffset,
    endOffset: row.endOffset,
    createdAt: toIso(row.createdAt),
    userId: row.authorId,
    authorName: displayAuthorName(row.authorName),
    authorImage: resolveAuthorImage(
      row.authorId,
      row.avatarUpdatedAt,
      row.oauthImage,
    ),
    isAuthor: row.primaryRole === "author",
    own: row.authorId === userId,
  }));
}

async function getTastingRating(chapterId: string, userId: string) {
  const [row] = await db
    .select({ score: tastingRatings.score })
    .from(tastingRatings)
    .where(
      and(
        eq(tastingRatings.chapterId, chapterId),
        eq(tastingRatings.userId, userId),
      ),
    )
    .limit(1);

  if (!row || !isTastingRatingScore(row.score)) return null;
  return row.score;
}

export async function upsertTastingRating(
  chapterId: string,
  score: number,
) {
  const userId = await requireUserId();
  if (!chapterId) {
    return { ok: false as const, error: "Texto inválido." };
  }
  if (!isTastingRatingScore(score)) {
    return { ok: false as const, error: "Avaliação inválida." };
  }

  const [tasting] = await db
    .select({
      chapterId: tastingChapters.chapterId,
      authorId: tastingChapters.authorId,
      audience: tastingChapters.audience,
    })
    .from(tastingChapters)
    .where(
      and(
        eq(tastingChapters.chapterId, chapterId),
        eq(tastingChapters.status, "active"),
      ),
    )
    .limit(1);

  if (!tasting || !(await readerMayReadTasting(tasting, userId))) {
    return { ok: false as const, error: "Este trecho não está mais disponível." };
  }

  const now = new Date();
  await db
    .insert(tastingRatings)
    .values({
      userId,
      chapterId,
      score,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [tastingRatings.userId, tastingRatings.chapterId],
      set: {
        score,
        updatedAt: now,
      },
    });

  return { ok: true as const, score };
}

export async function setOwnedTastingCirculation(
  chapterId: string,
  status: TastingCirculationStatus,
) {
  const userId = await requireUserId();
  if (!chapterId || !isTastingCirculationStatus(status)) {
    return { ok: false as const, error: "Status inválido." };
  }

  const [updated] = await db
    .update(tastingChapters)
    .set({ status, updatedAt: new Date() })
    .where(
      and(
        eq(tastingChapters.chapterId, chapterId),
        eq(tastingChapters.authorId, userId),
      ),
    )
    .returning({ chapterId: tastingChapters.chapterId });

  if (!updated) {
    return { ok: false as const, error: "Texto não encontrado." };
  }

  return { ok: true as const, authorId: userId };
}

export async function setOwnedChapterTasting(
  chapterId: string,
  available: boolean,
  input?: TastingPublishInput,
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

  const prepared = prepareTastingPublish(input);
  if (!prepared.ok) return { ok: false, tasting: false, error: prepared.error };

  const content = asJSONContent(owned.content) ?? EMPTY_DOCUMENT_CONTENT;
  const written = await writeTastingSnapshot(
    chapterId,
    content,
    undefined,
    prepared.input.synopsis,
    prepared.input.release,
  );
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

export async function setOwnedSectionTasting(
  manuscriptId: string,
  folderId: string,
  available: boolean,
  input?: TastingPublishInput,
): Promise<{ ok: boolean; tasting: boolean; error?: string; truncated?: boolean }> {
  const userId = await requireUserId();
  if (!manuscriptId || !folderId) {
    return { ok: false, tasting: false, error: "Seção inválida." };
  }

  const [owned] = await db
    .select({
      id: documents.id,
      structure: documents.structure,
    })
    .from(documents)
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) return { ok: false, tasting: false, error: "Original não encontrado." };

  const structure = sanitizeStructure(owned.structure);
  const folder = structure ? findFolderById(structure.nodes, folderId) : null;
  if (!folder || folder.type !== "folder") {
    return { ok: false, tasting: false, error: "Seção não encontrada." };
  }

  if (!available) {
    await db
      .delete(tastingChapters)
      .where(eq(tastingChapters.chapterId, folderId));
    await db.delete(chapters).where(eq(chapters.id, folderId));
    return { ok: true, tasting: false };
  }

  const prepared = prepareTastingPublish(input);
  if (!prepared.ok) return { ok: false, tasting: false, error: prepared.error };

  const written = await writeSectionTastingSnapshot(
    owned.id,
    folder,
    prepared.input.synopsis,
    prepared.input.release,
  );
  if (!written.ok) {
    return {
      ok: false,
      tasting: false,
      error:
        written.error ??
        "Esta seção ainda não tem texto para disponibilizar.",
    };
  }

  return { ok: true, tasting: true, truncated: written.truncated };
}

export async function publishOwnedTastingSelection(
  manuscriptId: string,
  requestedIds: string[],
  input: TastingPublishInput,
): Promise<{
  ok: boolean;
  publishedId?: string;
  removedIds: string[];
  truncated?: boolean;
  error?: string;
}> {
  const prepared = prepareTastingPublish(input);
  if (!prepared.ok) return { ok: false, removedIds: [], error: prepared.error };

  const userId = await requireUserId();
  const wanted = new Set(requestedIds.filter(Boolean));
  if (!manuscriptId || wanted.size === 0) {
    return { ok: false, removedIds: [], error: "Marque ao menos um capítulo." };
  }

  const [owned] = await db
    .select({
      id: documents.id,
      title: documents.title,
      structure: documents.structure,
    })
    .from(documents)
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) {
    return { ok: false, removedIds: [], error: "Original não encontrado." };
  }

  if (isCreationDefaultBookTitle(owned.title)) {
    return {
      ok: false,
      removedIds: [],
      error:
        "Troque o título da obra antes de disponibilizar. O nome da estrutura não pode ir para a capa.",
    };
  }

  const structure = sanitizeStructure(owned.structure);
  if (!structure) {
    return { ok: false, removedIds: [], error: "Estrutura inválida." };
  }

  const ordered = collectDocumentIds(structure.nodes).filter((id) => wanted.has(id));
  if (ordered.length === 0) {
    return { ok: false, removedIds: [], error: "Marque ao menos um capítulo." };
  }

  const titles = collectNodeTitles(structure.nodes);
  for (const id of ordered) {
    const issue = tastingTitleIssue(titles.get(id) ?? "");
    if (issue) return { ok: false, removedIds: [], error: issue };
  }

  const bundleId = tastingBundleChapterId(manuscriptId);

  if (ordered.length === 1) {
    const written = await setOwnedChapterTasting(ordered[0], true, prepared.input);
    if (!written.ok) {
      return {
        ok: false,
        removedIds: [],
        error: written.error ?? "Não foi possível disponibilizar o capítulo.",
      };
    }
    await db.delete(chapters).where(eq(chapters.id, bundleId));
    return {
      ok: true,
      publishedId: ordered[0],
      removedIds: [bundleId],
      truncated: written.truncated,
    };
  }

  const rows = await db
    .select({
      id: chapters.id,
      content: chapters.content,
    })
    .from(chapters)
    .where(
      and(eq(chapters.manuscriptId, manuscriptId), inArray(chapters.id, ordered)),
    );

  const byId = new Map(
    rows.map((row) => [row.id, asJSONContent(row.content) ?? EMPTY_DOCUMENT_CONTENT]),
  );
  const parts = ordered.map((id) => {
    const raw = titles.get(id) ?? "";
    return {
      title: isUntitledChapterTitle(raw) ? "" : raw,
      content: byId.get(id) ?? EMPTY_DOCUMENT_CONTENT,
    };
  });
  const concatenated = concatJsonContents(parts);
  const now = new Date();

  await db
    .insert(chapters)
    .values({
      id: bundleId,
      manuscriptId,
      content: concatenated,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: chapters.id,
      set: {
        content: concatenated,
        updatedAt: now,
      },
    });

  const written = await writeTastingSnapshot(
    bundleId,
    concatenated,
    "",
    prepared.input.synopsis,
    prepared.input.release,
  );
  if (!written.ok) {
    await db.delete(chapters).where(eq(chapters.id, bundleId));
    return {
      ok: false,
      removedIds: [],
      error: written.error ?? "Não foi possível disponibilizar a seleção.",
    };
  }

  await db
    .delete(tastingChapters)
    .where(inArray(tastingChapters.chapterId, ordered));

  return {
    ok: true,
    publishedId: bundleId,
    removedIds: ordered,
    truncated: written.truncated,
  };
}

export async function publishOwnedTastingPassage(
  manuscriptId: string,
  content: JSONContent,
  input: TastingPublishInput,
  chapterTitle: string,
): Promise<{ ok: boolean; publishedId?: string; error?: string }> {
  const prepared = prepareTastingPublish(input);
  if (!prepared.ok) return { ok: false, error: prepared.error };

  const userId = await requireUserId();
  if (!manuscriptId) return { ok: false, error: "Original inválido." };

  const parsed = asJSONContent(content);
  if (!parsed) return { ok: false, error: "Não foi possível ler o trecho selecionado." };

  const words = countWords(extractCountableText(parsed));
  if (words <= 0) return { ok: false, error: "Selecione um trecho com texto." };
  if (prepared.input.release.audience !== "beta" && words > MAX_TASTING_WORDS) {
    return {
      ok: false,
      error: `O trecho selecionado tem ${words.toLocaleString("pt-BR")} palavras. O limite é ${MAX_TASTING_WORDS.toLocaleString("pt-BR")}.`,
    };
  }

  const [owned] = await db
    .select({
      id: documents.id,
      title: documents.title,
    })
    .from(documents)
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) return { ok: false, error: "Original não encontrado." };

  if (isCreationDefaultBookTitle(owned.title)) {
    return {
      ok: false,
      error:
        "Troque o título da obra antes de disponibilizar. O nome da estrutura não pode ir para a capa.",
    };
  }

  const passageId = tastingPassageChapterId(manuscriptId);
  const title =
    isUntitledChapterTitle(chapterTitle) || tastingTitleIssue(chapterTitle)
      ? "Trecho"
      : chapterTitle.trim();
  const now = new Date();

  await db
    .insert(chapters)
    .values({
      id: passageId,
      manuscriptId,
      content: parsed,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: chapters.id,
      set: {
        content: parsed,
        updatedAt: now,
      },
    });

  const written = await writeTastingSnapshot(
    passageId,
    parsed,
    title,
    prepared.input.synopsis,
    prepared.input.release,
  );
  if (!written.ok) {
    return {
      ok: false,
      error: written.error ?? "Não foi possível disponibilizar o trecho.",
    };
  }

  return { ok: true, publishedId: passageId };
}

export async function withdrawOwnedManuscriptTasting(
  manuscriptId: string,
  scope: "all" | "bundle" = "all",
): Promise<{ ok: boolean; removedIds: string[]; error?: string }> {
  const userId = await requireUserId();
  if (!manuscriptId) {
    return { ok: false, removedIds: [], error: "Original inválido." };
  }

  const [owned] = await db
    .select({
      id: documents.id,
      structure: documents.structure,
    })
    .from(documents)
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) {
    return { ok: false, removedIds: [], error: "Original não encontrado." };
  }

  const structure = sanitizeStructure(owned.structure);
  const realIds = new Set(collectDocumentIds(structure?.nodes ?? []));
  const bundleId = tastingBundleChapterId(manuscriptId);
  const rows = await db
    .select({ chapterId: tastingChapters.chapterId })
    .from(tastingChapters)
    .where(eq(tastingChapters.manuscriptId, manuscriptId));

  const targets =
    scope === "bundle"
      ? rows.filter((row) => row.chapterId === bundleId)
      : rows;

  if (targets.length === 0) return { ok: true, removedIds: [] };

  const removedIds = targets.map((row) => row.chapterId);
  const syntheticIds = removedIds.filter((id) => !realIds.has(id));

  await db
    .delete(tastingChapters)
    .where(inArray(tastingChapters.chapterId, removedIds));

  if (syntheticIds.length > 0) {
    await db.delete(chapters).where(inArray(chapters.id, syntheticIds));
  }

  return { ok: true, removedIds };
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

  if (existing) {
    const written = await writeTastingSnapshot(chapterId, content);
    if (!written.ok) {
      await db
        .delete(tastingChapters)
        .where(eq(tastingChapters.chapterId, chapterId));
    }
  }

  await refreshParentSectionTasting(chapterId);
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
    ? collectNodeTitles(patch.structure.nodes)
    : null;
  const now = new Date();

  for (const row of rows) {
    const rawTitle = titles?.get(row.chapterId);
    const chapterTitle =
      rawTitle === undefined
        ? undefined
        : isUntitledChapterTitle(rawTitle)
          ? ""
          : rawTitle;
    const hasChapterTitle = chapterTitle !== undefined;
    if (patch.bookTitle === undefined && !hasChapterTitle) continue;

    await db
      .update(tastingChapters)
      .set({
        ...(patch.bookTitle !== undefined ? { bookTitle: patch.bookTitle } : {}),
        ...(hasChapterTitle ? { chapterTitle } : {}),
        updatedAt: now,
      })
      .where(eq(tastingChapters.chapterId, row.chapterId));
  }
}

function prepareTastingPublish(
  input: TastingPublishInput | undefined,
): { ok: true; input: TastingPublishInput } | { ok: false; error: string } {
  if (!input) {
    return {
      ok: false,
      error: "Escolha se o texto fica público ou só para leitores beta.",
    };
  }
  const synopsisIssue = tastingSynopsisIssue(input.synopsis);
  if (synopsisIssue) return { ok: false, error: synopsisIssue };
  const releaseIssue = tastingReleaseShapeIssue(input.release);
  if (releaseIssue) return { ok: false, error: releaseIssue };
  return { ok: true, input };
}

async function writeTastingSnapshot(
  chapterId: string,
  content: JSONContent,
  titleOverride?: string,
  synopsis?: string,
  release?: TastingRelease,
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

  const [previous] = await db
    .select({
      synopsis: tastingChapters.synopsis,
      audience: tastingChapters.audience,
    })
    .from(tastingChapters)
    .where(eq(tastingChapters.chapterId, chapterId))
    .limit(1);

  let nextSynopsis = previous?.synopsis ?? "";
  if (synopsis !== undefined) {
    const synopsisIssue = tastingSynopsisIssue(synopsis);
    if (synopsisIssue) return { ok: false, error: synopsisIssue };
    nextSynopsis = normalizeTastingSynopsis(synopsis);
  }

  let nextRelease: TastingRelease | undefined;
  if (release) {
    const resolved = await resolveTastingRelease(row.authorId, release);
    if (!resolved.ok) return { ok: false, error: resolved.error };
    nextRelease = resolved.release;
  }

  if (isCreationDefaultBookTitle(row.bookTitle)) {
    return {
      ok: false,
      error:
        "Troque o título da obra antes de disponibilizar. O nome da estrutura não pode ir para a capa.",
    };
  }

  const wordLimit =
    (nextRelease?.audience ?? previous?.audience) === "beta"
      ? Number.MAX_SAFE_INTEGER
      : MAX_TASTING_WORDS;
  const { content: capped, wordCount, truncated } = truncateJsonContent(
    content,
    wordLimit,
  );

  if (wordCount <= 0) {
    return {
      ok: false,
      error: "Este capítulo ainda não tem texto para disponibilizar.",
    };
  }

  const structure = sanitizeStructure(row.structure);
  const titles = collectNodeTitles(structure?.nodes ?? []);
  const storedTitle = titles.get(chapterId) ?? "";
  const chapterTitle =
    titleOverride ?? (isUntitledChapterTitle(storedTitle) ? "" : storedTitle);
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
      synopsis: nextSynopsis,
      ...(nextRelease ? { audience: nextRelease.audience } : {}),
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
        synopsis: nextSynopsis,
        ...(nextRelease ? { audience: nextRelease.audience } : {}),
        wordCount,
        truncated,
        updatedAt: now,
      },
    });

  if (nextRelease) {
    await db
      .delete(tastingBetaGrants)
      .where(eq(tastingBetaGrants.chapterId, row.chapterId));
    if (nextRelease.audience === "beta") {
      await db.insert(tastingBetaGrants).values(
        nextRelease.readerIds.map((readerId) => ({
          chapterId: row.chapterId,
          readerId,
        })),
      );
    }
  }

  return { ok: true, truncated };
}

async function refreshParentSectionTasting(chapterId: string) {
  const [row] = await db
    .select({
      manuscriptId: chapters.manuscriptId,
      structure: documents.structure,
    })
    .from(chapters)
    .innerJoin(documents, eq(documents.id, chapters.manuscriptId))
    .where(eq(chapters.id, chapterId))
    .limit(1);

  if (!row) return;

  const structure = sanitizeStructure(row.structure);
  if (!structure) return;

  const folder = findParentFolder(structure.nodes, chapterId);
  if (!folder) return;

  const [tasting] = await db
    .select({ chapterId: tastingChapters.chapterId })
    .from(tastingChapters)
    .where(eq(tastingChapters.chapterId, folder.id))
    .limit(1);

  if (!tasting) return;

  const written = await writeSectionTastingSnapshot(row.manuscriptId, folder);
  if (!written.ok) {
    await db
      .delete(tastingChapters)
      .where(eq(tastingChapters.chapterId, folder.id));
    await db.delete(chapters).where(eq(chapters.id, folder.id));
  }
}

async function writeSectionTastingSnapshot(
  manuscriptId: string,
  folder: ManuscriptStructureFolderNode,
  synopsis?: string,
  release?: TastingRelease,
): Promise<{ ok: boolean; truncated?: boolean; error?: string }> {

  const documentIds = collectDocumentIds(folder.children);
  if (documentIds.length === 0) {
    return {
      ok: false,
      error: "Esta seção ainda não tem arquivos para disponibilizar.",
    };
  }

  const rows = await db
    .select({
      id: chapters.id,
      content: chapters.content,
    })
    .from(chapters)
    .where(
      and(
        eq(chapters.manuscriptId, manuscriptId),
        inArray(chapters.id, documentIds),
      ),
    );

  const byId = new Map(
    rows.map((row) => [row.id, asJSONContent(row.content) ?? EMPTY_DOCUMENT_CONTENT]),
  );
  const titles = collectNodeTitles(folder.children);
  const parts = documentIds.map((id) => ({
    title: (() => {
      const raw = titles.get(id) ?? "";
      return isUntitledChapterTitle(raw) ? "" : raw;
    })(),
    content: byId.get(id) ?? EMPTY_DOCUMENT_CONTENT,
  }));

  const concatenated = concatJsonContents(parts);
  const now = new Date();

  await db
    .insert(chapters)
    .values({
      id: folder.id,
      manuscriptId,
      content: concatenated,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: chapters.id,
      set: {
        content: concatenated,
        updatedAt: now,
      },
    });

  const written = await writeTastingSnapshot(
    folder.id,
    concatenated,
    displayFolderTitle(folder),
    synopsis,
    release,
  );

  if (!written.ok) {
    await db.delete(chapters).where(eq(chapters.id, folder.id));
  }

  return written;
}

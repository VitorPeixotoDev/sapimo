import { cache } from "react";
import type { JSONContent } from "@tiptap/react";
import { and, desc, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isDocumentStatus, type DocumentStatus } from "@/lib/documents/status";
import {
  EMPTY_DOCUMENT_CONTENT,
  type DocumentListItem,
  type LocalDocumentImport,
  type OwnedDocument,
} from "@/lib/documents/types";
import {
  collectChapterRecords,
  collectDocumentIds,
  collectDocumentTitles,
  collectFolderIds,
  getProjectTemplate,
  getTemplateStyle,
  instantiateFreeManuscript,
  instantiateTemplate,
  isTemplateId,
  sanitizeStructure,
  toManuscript,
  toStructure,
  type ManuscriptLayout,
  type ManuscriptStructure,
} from "@/lib/manuscript";
import { isUntitledChapterTitle } from "@/lib/tasting/titles";
import {
  DEFAULT_DOCUMENT_WORKSPACE,
  sanitizeDocumentWorkspace,
} from "@/lib/documents/workspace";
import {
  normalizeEditorPreferences,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import { getDefaultPlotSnapshot, sanitizePlotSnapshot } from "@/lib/plot/parse";
import { countWords } from "@/lib/editor/text";
import { getSubscriberAuthors } from "@/lib/subscription/author-access";
import { measureTastingChapter } from "@/lib/tasting/measure";
import { addOwnedDailyWords, parseDateKey } from "@/lib/writing/dal";
import {
  listTastingChapterIds,
  refreshPublishedTasting,
  syncTastingMetadata,
} from "@/lib/tasting/dal";
import { db } from "@/src/db";
import { chapters, documents, userPreferences } from "@/src/db/schema";

const DOCUMENT_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TITLE_LENGTH = 180;
const MAX_IMPORTS = 50;

async function requireUserId() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  return userId;
}

function normalizeTitle(title: string | undefined) {
  const normalized = title?.trim().slice(0, MAX_TITLE_LENGTH);
  return normalized || "Sem título";
}

function toIso(value: Date) {
  return value.toISOString();
}

function toListItem(row: {
  id: string;
  title: string;
  status: unknown;
  updatedAt: Date;
}): DocumentListItem {
  return {
    id: row.id,
    title: row.title,
    status: asDocumentStatus(row.status),
    updatedAt: toIso(row.updatedAt),
  };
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

async function insertChapters(
  manuscriptId: string,
  records: { id: string; content: JSONContent }[],
) {
  if (records.length === 0) return;

  await db.insert(chapters).values(
    records.map((record) => ({
      id: record.id,
      manuscriptId,
      content: record.content,
    })),
  );
}

async function syncChapters(
  manuscriptId: string,
  structure: ManuscriptStructure,
) {
  const wanted = collectDocumentIds(structure.nodes);
  const folderIds = new Set(collectFolderIds(structure.nodes));
  const tastingIds = await listTastingChapterIds(manuscriptId);
  for (const id of tastingIds) {
    if (folderIds.has(id) && !wanted.includes(id)) wanted.push(id);
  }
  const wantedSet = new Set(wanted);
  const existing = await db
    .select({ id: chapters.id })
    .from(chapters)
    .where(eq(chapters.manuscriptId, manuscriptId));
  const existingIds = new Set(existing.map((row) => row.id));

  const toInsert = wanted.filter((id) => !existingIds.has(id));
  const toDelete = existing
    .map((row) => row.id)
    .filter((id) => !wantedSet.has(id));

  if (toInsert.length > 0) {
    await db.insert(chapters).values(
      toInsert.map((id) => ({
        id,
        manuscriptId,
        content: EMPTY_DOCUMENT_CONTENT,
      })),
    );
  }

  if (toDelete.length > 0) {
    await db
      .delete(chapters)
      .where(
        and(eq(chapters.manuscriptId, manuscriptId), inArray(chapters.id, toDelete)),
      );
  }
}

async function touchManuscript(manuscriptId: string, userId: string) {
  await db
    .update(documents)
    .set({ updatedAt: new Date() })
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)));
}

export const listOwnedDocuments = cache(async (): Promise<DocumentListItem[]> => {
  const userId = await requireUserId();
  const rows = await db
    .select({
      id: documents.id,
      title: documents.title,
      status: documents.status,
      updatedAt: documents.updatedAt,
    })
    .from(documents)
    .where(eq(documents.userId, userId))
    .orderBy(desc(documents.updatedAt));

  return rows.map(toListItem);
});

export async function listOwnedManuscriptChapters(manuscriptId: string) {
  const userId = await requireUserId();
  if (!manuscriptId) return null;

  const [row] = await db
    .select({
      title: documents.title,
      structure: documents.structure,
    })
    .from(documents)
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .limit(1);

  if (!row) return null;

  const structure = sanitizeStructure(row.structure);
  const nodes = structure?.nodes ?? [];
  const titles = collectDocumentTitles(nodes);

  return {
    title: row.title,
    chapters: collectDocumentIds(nodes).map((id) => {
      const raw = titles.get(id) ?? "";
      return {
        id,
        title: isUntitledChapterTitle(raw) ? "Sem nome" : raw.trim(),
      };
    }),
  };
}

export const getOwnedDocument = cache(
  async (docId: string): Promise<OwnedDocument | null> => {
    const userId = await requireUserId();
    const [row] = await db
      .select({
        id: documents.id,
        title: documents.title,
        status: documents.status,
        structure: documents.structure,
        plot: documents.plot,
        workspace: documents.workspace,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .where(and(eq(documents.id, docId), eq(documents.userId, userId)))
      .limit(1);

    if (!row) return null;

    const structure =
      sanitizeStructure(row.structure) ??
      toStructure(toManuscript(EMPTY_DOCUMENT_CONTENT));
    const activeId =
      structure.activeNodeId || collectDocumentIds(structure.nodes)[0];

    const loadedChapters: Record<string, JSONContent> = {};
    const tastingChapterIdsPromise = listTastingChapterIds(row.id);
    if (activeId) {
      const [chapter] = await db
        .select({
          id: chapters.id,
          content: chapters.content,
        })
        .from(chapters)
        .where(
          and(eq(chapters.manuscriptId, row.id), eq(chapters.id, activeId)),
        )
        .limit(1);

      if (chapter) {
        loadedChapters[chapter.id] =
          asJSONContent(chapter.content) ?? EMPTY_DOCUMENT_CONTENT;
      }
    }

    return {
      id: row.id,
      title: row.title,
      status: asDocumentStatus(row.status),
      structure: {
        ...structure,
        activeNodeId: activeId ?? structure.activeNodeId,
      },
      plot: sanitizePlotSnapshot(row.plot),
      workspace: sanitizeDocumentWorkspace(row.workspace),
      chapters: loadedChapters,
      tastingChapterIds: await tastingChapterIdsPromise,
      updatedAt: toIso(row.updatedAt),
    };
  },
);

export async function getOwnedChapterContent(chapterId: string) {
  const userId = await requireUserId();
  if (!chapterId) return null;

  const [row] = await db
    .select({
      id: chapters.id,
      content: chapters.content,
    })
    .from(chapters)
    .innerJoin(documents, eq(documents.id, chapters.manuscriptId))
    .where(and(eq(chapters.id, chapterId), eq(documents.userId, userId)))
    .limit(1);

  if (!row) return null;
  return asJSONContent(row.content) ?? EMPTY_DOCUMENT_CONTENT;
}

export async function listOwnedChapterMeasures(manuscriptId: string) {
  const userId = await requireUserId();
  if (!manuscriptId) return [];

  const [owned] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) return [];

  const rows = await db
    .select({
      id: chapters.id,
      content: chapters.content,
    })
    .from(chapters)
    .where(eq(chapters.manuscriptId, manuscriptId));

  return rows.map((row) => ({
    id: row.id,
    ...measureTastingChapter(asJSONContent(row.content) ?? EMPTY_DOCUMENT_CONTENT),
  }));
}

export async function countOwnedDocumentWords(docId: string) {
  const userId = await requireUserId();
  if (!DOCUMENT_ID_RE.test(docId)) return null;

  const [owned] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.id, docId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) return null;

  const rows = await db
    .select({ content: chapters.content })
    .from(chapters)
    .where(eq(chapters.manuscriptId, docId));

  return rows.reduce(
    (total, row) =>
      total + countWords(asJSONContent(row.content) ?? EMPTY_DOCUMENT_CONTENT),
    0,
  );
}

export async function createOwnedDocument(
  templateId: string,
  layout: ManuscriptLayout = "prestructured",
  title?: string,
) {
  if (!isTemplateId(templateId)) {
    throw new Error("Modelo inválido.");
  }

  const template = getProjectTemplate(templateId);
  if (!template) {
    throw new Error("Modelo inválido.");
  }

  const userId = await requireUserId();
  const manuscript =
    layout === "free"
      ? instantiateFreeManuscript(template)
      : instantiateTemplate(template);
  const structure = toStructure(manuscript);
  const id = crypto.randomUUID();

  await db.insert(documents).values({
    id,
    userId,
    title:
      title?.trim().slice(0, MAX_TITLE_LENGTH) ||
      (layout === "free"
        ? (getTemplateStyle(template.template_id)?.name ?? template.name)
        : template.name),
    structure,
    plot: getDefaultPlotSnapshot(template.template_id, structure),
    workspace: DEFAULT_DOCUMENT_WORKSPACE,
  });

  await insertChapters(id, collectChapterRecords(manuscript.nodes));
  return id;
}

function asDocumentStatus(value: unknown): DocumentStatus {
  return isDocumentStatus(value) ? value : "mesa_de_trabalho";
}

export async function updateOwnedDocumentStatus(docId: string, status: string) {
  const userId = await requireUserId();
  if (!DOCUMENT_ID_RE.test(docId) || !isDocumentStatus(status)) return false;

  const [updated] = await db
    .update(documents)
    .set({
      status,
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, docId), eq(documents.userId, userId)))
    .returning({ id: documents.id });

  return Boolean(updated);
}

export async function updateOwnedDocument(
  docId: string,
  patch: { title?: string },
) {
  const userId = await requireUserId();
  const nextTitle =
    patch.title !== undefined ? normalizeTitle(patch.title) : undefined;
  const [updated] = await db
    .update(documents)
    .set({
      ...(nextTitle !== undefined ? { title: nextTitle } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, docId), eq(documents.userId, userId)))
    .returning({ id: documents.id });

  if (updated && nextTitle !== undefined) {
    await syncTastingMetadata(updated.id, { bookTitle: nextTitle });
  }

  return Boolean(updated);
}

export async function updateManuscriptStructure(
  manuscriptId: string,
  newStructure: unknown,
) {
  const userId = await requireUserId();
  const structure = sanitizeStructure(newStructure);
  if (!structure) return false;

  const [updated] = await db
    .update(documents)
    .set({
      structure,
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .returning({ id: documents.id });

  if (!updated) return false;

  await syncChapters(updated.id, structure);
  await syncTastingMetadata(updated.id, { structure });
  return true;
}

export async function updateOwnedPlot(
  manuscriptId: string,
  nextPlot: unknown,
) {
  const userId = await requireUserId();
  if (!(await getSubscriberAuthors(userId))) return false;
  if (!DOCUMENT_ID_RE.test(manuscriptId)) return false;

  const plot = sanitizePlotSnapshot(nextPlot);
  if (!plot) return false;

  const [updated] = await db
    .update(documents)
    .set({
      plot,
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .returning({ id: documents.id });

  return Boolean(updated);
}

export async function updateOwnedWorkspace(
  manuscriptId: string,
  nextWorkspace: unknown,
) {
  const userId = await requireUserId();
  if (!DOCUMENT_ID_RE.test(manuscriptId)) return false;

  const workspace = sanitizeDocumentWorkspace(nextWorkspace);

  const [updated] = await db
    .update(documents)
    .set({
      workspace,
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, manuscriptId), eq(documents.userId, userId)))
    .returning({ id: documents.id });

  return Boolean(updated);
}

export async function getOwnedEditorPreferences(): Promise<EditorPreferences> {
  const userId = await requireUserId();
  const [row] = await db
    .select({ editor: userPreferences.editor })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  return normalizeEditorPreferences(row?.editor);
}

export async function updateOwnedEditorPreferences(
  patch: Partial<EditorPreferences>,
) {
  const userId = await requireUserId();
  const [row] = await db
    .select({ editor: userPreferences.editor })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  if (!row) return false;

  const editor = normalizeEditorPreferences({
    ...normalizeEditorPreferences(row.editor),
    ...patch,
  });

  const [updated] = await db
    .update(userPreferences)
    .set({ editor })
    .where(eq(userPreferences.userId, userId))
    .returning({ userId: userPreferences.userId });

  return Boolean(updated);
}

export async function updateChapterContent(
  chapterId: string,
  content: unknown,
  writtenOn?: string,
) {
  const userId = await requireUserId();
  const json = asJSONContent(content);
  if (!chapterId || !json) return false;

  const [owned] = await db
    .select({
      id: chapters.id,
      manuscriptId: chapters.manuscriptId,
      content: chapters.content,
    })
    .from(chapters)
    .innerJoin(documents, eq(documents.id, chapters.manuscriptId))
    .where(and(eq(chapters.id, chapterId), eq(documents.userId, userId)))
    .limit(1);

  if (!owned) return false;

  const previousWords = countWords(
    asJSONContent(owned.content) ?? EMPTY_DOCUMENT_CONTENT,
  );
  const nextWords = countWords(json);

  const [updated] = await db
    .update(chapters)
    .set({
      content: json,
      updatedAt: new Date(),
    })
    .where(
      and(eq(chapters.id, chapterId), eq(chapters.manuscriptId, owned.manuscriptId)),
    )
    .returning({ id: chapters.id });

  if (!updated) return false;

  const date = parseDateKey(writtenOn);
  const delta = nextWords - previousWords;
  if (date && delta > 0) {
    await addOwnedDailyWords(userId, date, delta);
  }

  await refreshPublishedTasting(chapterId, json);
  await touchManuscript(owned.manuscriptId, userId);
  return true;
}

export async function deleteOwnedDocument(docId: string) {
  const userId = await requireUserId();
  if (!DOCUMENT_ID_RE.test(docId)) return false;

  const [deleted] = await db
    .delete(documents)
    .where(and(eq(documents.id, docId), eq(documents.userId, userId)))
    .returning({ id: documents.id });

  return Boolean(deleted);
}

export async function importOwnedDocuments(items: LocalDocumentImport[]) {
  const userId = await requireUserId();
  const incoming = items
    .filter((item) => DOCUMENT_ID_RE.test(item.id))
    .slice(0, MAX_IMPORTS);

  if (incoming.length === 0) {
    return { imported: 0 };
  }

  let imported = 0;

  for (const item of incoming) {
    const manuscript = toManuscript(item.content);
    const [inserted] = await db
      .insert(documents)
      .values({
        id: item.id,
        userId,
        title: normalizeTitle(item.title),
        structure: toStructure(manuscript),
        workspace: DEFAULT_DOCUMENT_WORKSPACE,
        updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
      })
      .onConflictDoNothing({ target: documents.id })
      .returning({ id: documents.id });

    if (!inserted) continue;

    await insertChapters(inserted.id, collectChapterRecords(manuscript.nodes));
    imported += 1;
  }

  return { imported };
}

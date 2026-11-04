"use server";

import { revalidatePath } from "next/cache";
import type { JSONContent } from "@tiptap/react";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import {
  createOwnedDocument as createOwnedDocumentRecord,
  deleteOwnedDocument as deleteOwnedDocumentRecord,
  getOwnedChapterContent,
  countOwnedDocumentWords,
  listOwnedChapterMeasures,
  listOwnedManuscriptChapters as listOwnedManuscriptChaptersRecord,
  getOwnedEditorPreferences as getOwnedEditorPreferencesRecord,
  importOwnedDocuments as importOwnedDocumentRecords,
  updateChapterContent as updateChapterContentRecord,
  updateManuscriptStructure as updateManuscriptStructureRecord,
  updateOwnedDocument as updateOwnedDocumentRecord,
  updateOwnedDocumentStatus as updateOwnedDocumentStatusRecord,
  updateOwnedEditorPreferences as updateOwnedEditorPreferencesRecord,
  updateOwnedPlot as updateOwnedPlotRecord,
  updateOwnedWorkspace as updateOwnedWorkspaceRecord,
} from "@/lib/documents/dal";
import type { DocumentStatus } from "@/lib/documents/status";
import type { LocalDocumentImport } from "@/lib/documents/types";
import type { DocumentWorkspace } from "@/lib/documents/workspace";
import type { EditorPreferences } from "@/lib/editor-preferences";
import type { ManuscriptLayout, ManuscriptStructure } from "@/lib/manuscript";
import type { PlotSnapshot } from "@/lib/plot/types";

export async function createOwnedDocument(
  templateId: string,
  layout: ManuscriptLayout = "prestructured",
  title?: string,
) {
  const id = await createOwnedDocumentRecord(templateId, layout, title);
  revalidatePath("/dashboard");
  revalidatePath(ORIGINAIS_HREF);
  return { id };
}

export async function updateOwnedDocument(
  docId: string,
  patch: { title?: string },
) {
  const ok = await updateOwnedDocumentRecord(docId, patch);
  if (ok) {
    revalidatePath("/dashboard");
    revalidatePath(ORIGINAIS_HREF);
  }
  return { ok };
}

export async function updateManuscriptStructure(
  manuscriptId: string,
  newStructure: ManuscriptStructure,
) {
  const ok = await updateManuscriptStructureRecord(manuscriptId, newStructure);
  if (ok) {
    revalidatePath(`/editor/${manuscriptId}`);
    revalidatePath(`/editor/${manuscriptId}/trama`);
    revalidatePath("/dashboard");
    revalidatePath(ORIGINAIS_HREF);
  }
  return { ok };
}

export async function updatePlotSnapshot(
  manuscriptId: string,
  snapshot: PlotSnapshot,
) {
  const ok = await updateOwnedPlotRecord(manuscriptId, snapshot);
  return { ok };
}

export async function updateDocumentWorkspace(
  manuscriptId: string,
  workspace: DocumentWorkspace,
) {
  const ok = await updateOwnedWorkspaceRecord(manuscriptId, workspace);
  return { ok };
}

export async function getEditorPreferences() {
  return getOwnedEditorPreferencesRecord();
}

export async function updateEditorPreferences(
  patch: Partial<EditorPreferences>,
) {
  const ok = await updateOwnedEditorPreferencesRecord(patch);
  return { ok };
}

export async function updateChapterContent(
  chapterId: string,
  content: JSONContent | string,
  writtenOn?: string,
) {
  let payload: unknown = content;
  if (typeof content === "string") {
    try {
      payload = JSON.parse(content);
    } catch {
      return { ok: false };
    }
  }

  const ok = await updateChapterContentRecord(chapterId, payload, writtenOn);
  return { ok };
}

export async function updateDocumentStatus(
  documentId: string,
  status: DocumentStatus,
) {
  const ok = await updateOwnedDocumentStatusRecord(documentId, status);
  if (ok) {
    revalidatePath("/dashboard");
    revalidatePath(ORIGINAIS_HREF);
  }
  return { ok };
}

export async function getChapterContent(chapterId: string) {
  const content = await getOwnedChapterContent(chapterId);
  return { content };
}

export async function listChapterMeasures(manuscriptId: string) {
  const measures = await listOwnedChapterMeasures(manuscriptId);
  return { measures };
}

export async function getDocumentWordCount(docId: string) {
  const words = await countOwnedDocumentWords(docId);
  return { words };
}

export async function deleteOwnedDocument(docId: string) {
  const ok = await deleteOwnedDocumentRecord(docId);
  if (ok) {
    revalidatePath("/dashboard");
    revalidatePath(ORIGINAIS_HREF);
    revalidatePath(`/editor/${docId}`);
  }
  return { ok };
}

export async function listManuscriptChapters(manuscriptId: string) {
  return listOwnedManuscriptChaptersRecord(manuscriptId);
}

export async function importOwnedDocuments(items: LocalDocumentImport[]) {
  const result = await importOwnedDocumentRecords(items);
  if (result.imported > 0) {
    revalidatePath("/dashboard");
    revalidatePath(ORIGINAIS_HREF);
  }
  return result;
}

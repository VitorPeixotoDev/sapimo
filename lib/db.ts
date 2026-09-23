import Dexie, { type EntityTable } from "dexie";
import type { DocumentContent } from "@/lib/documents/types";
import {
  DEFAULT_EDITOR_PREFERENCES,
  normalizeEditorPreferences,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import { updateEditorPreferences } from "@/src/actions/documents";

export { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/types";
export {
  countCharacters,
  countCharactersInString,
  countWords,
  extractCountableText,
  extractPlainText,
} from "@/lib/editor/text";

export type WritingDocument = {
  id: string;
  title: string;
  content: DocumentContent;
  updatedAt: Date;
};

export type UserPreferenceRecord = EditorPreferences & {
  id: string;
  updatedAt: Date;
};

export type DailyWordRecord = {
  date: string;
  words: number;
};

export const USER_PREFERENCES_ID = "default";

export const db = new Dexie("sapimo") as Dexie & {
  documents: EntityTable<WritingDocument, "id">;
  userPreferences: EntityTable<UserPreferenceRecord, "id">;
  dailyWords: EntityTable<DailyWordRecord, "date">;
};

db.version(1).stores({
  documents: "id, title, updatedAt",
});

db.version(2).stores({
  documents: "id, title, updatedAt",
  userPreferences: "id",
});

db.version(3).stores({
  documents: "id, title, updatedAt",
  userPreferences: "id",
  dailyWords: "date",
});

export async function listLocalDocuments() {
  return db.documents.toArray();
}

export async function clearLocalDocuments() {
  await db.documents.clear();
}

export async function getUserPreferences(): Promise<EditorPreferences> {
  const existing = await db.userPreferences.get(USER_PREFERENCES_ID);
  if (existing) return normalizeEditorPreferences(existing);
  return DEFAULT_EDITOR_PREFERENCES;
}

export async function saveUserPreferences(patch: Partial<EditorPreferences>) {
  const current = await getUserPreferences();
  const next = normalizeEditorPreferences({ ...current, ...patch });
  await db.userPreferences.put({
    id: USER_PREFERENCES_ID,
    ...next,
    updatedAt: new Date(),
  });
  try {
    await updateEditorPreferences(patch);
  } catch {
    // keep the local cache; the next successful sync overwrites the server
  }
  return next;
}

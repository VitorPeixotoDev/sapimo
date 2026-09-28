import type { JSONContent } from "@tiptap/react";

const revisions = new Map<string, number>();

export type LocalDraft = {
  revision: number;
  content: JSONContent;
};

export function draftStorageKey(chapterId: string) {
  return `sapimo_draft_${chapterId}`;
}

function isJSONContent(value: unknown): value is JSONContent {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    typeof (value as { type?: unknown }).type === "string"
  );
}

function readStored(chapterId: string): LocalDraft | null {
  if (!chapterId || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(draftStorageKey(chapterId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { revision?: unknown; content?: unknown };
    if (!Number.isInteger(parsed.revision) || !isJSONContent(parsed.content)) {
      window.localStorage.removeItem(draftStorageKey(chapterId));
      return null;
    }
    return {
      revision: parsed.revision as number,
      content: parsed.content,
    };
  } catch {
    return null;
  }
}

function currentRevision(chapterId: string) {
  const known = revisions.get(chapterId);
  if (known != null) return known;
  const stored = readStored(chapterId);
  const revision = stored?.revision ?? 0;
  if (revision > 0) revisions.set(chapterId, revision);
  return revision;
}

export function readLocalDraft(chapterId: string) {
  return readStored(chapterId);
}

export function peekDraftRevision(chapterId: string) {
  const revision = currentRevision(chapterId);
  return revision > 0 ? revision : null;
}

export function writeLocalDraft(chapterId: string, content: JSONContent) {
  if (!chapterId || typeof window === "undefined") return false;
  const revision = currentRevision(chapterId) + 1;
  revisions.set(chapterId, revision);
  try {
    window.localStorage.setItem(
      draftStorageKey(chapterId),
      JSON.stringify({ revision, content }),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearLocalDraftIfCurrent(chapterId: string, revision: number) {
  if (!chapterId || currentRevision(chapterId) !== revision) return false;
  revisions.delete(chapterId);
  if (typeof window === "undefined") return true;
  try {
    window.localStorage.removeItem(draftStorageKey(chapterId));
  } catch {
    return false;
  }
  return true;
}

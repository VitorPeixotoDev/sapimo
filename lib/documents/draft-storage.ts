import type { JSONContent } from "@tiptap/react";

const DRAFT_WRITE_MS = 400;

const revisions = new Map<string, number>();

type PendingDraft = {
  revision: number;
  content: JSONContent;
  timer: number;
};

const pendingDrafts = new Map<string, PendingDraft>();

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
  const pending = pendingDrafts.get(chapterId);
  if (pending) return { revision: pending.revision, content: pending.content };
  return readStored(chapterId);
}

export function peekDraftRevision(chapterId: string) {
  const revision = currentRevision(chapterId);
  return revision > 0 ? revision : null;
}

function rememberRevision(chapterId: string, content: JSONContent) {
  const current = pendingDrafts.get(chapterId);
  if (current) window.clearTimeout(current.timer);
  const revision = currentRevision(chapterId) + 1;
  revisions.set(chapterId, revision);
  return { revision, content };
}

function persistDraft(chapterId: string, revision: number, content: JSONContent) {
  if (typeof window === "undefined") return true;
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

export function writeLocalDraft(chapterId: string, content: JSONContent) {
  if (!chapterId || typeof window === "undefined") return false;
  const pending = pendingDrafts.get(chapterId);
  if (pending) {
    window.clearTimeout(pending.timer);
    pendingDrafts.delete(chapterId);
  }
  const next = rememberRevision(chapterId, content);
  return persistDraft(chapterId, next.revision, next.content);
}

export function scheduleLocalDraft(chapterId: string, content: JSONContent) {
  if (!chapterId || typeof window === "undefined") return false;
  const next = rememberRevision(chapterId, content);
  const timer = window.setTimeout(() => {
    flushScheduledDraft(chapterId);
  }, DRAFT_WRITE_MS);
  pendingDrafts.set(chapterId, { ...next, timer });
  return true;
}

export function flushScheduledDraft(chapterId: string) {
  const pending = pendingDrafts.get(chapterId);
  if (!pending) return true;
  window.clearTimeout(pending.timer);
  pendingDrafts.delete(chapterId);
  return persistDraft(chapterId, pending.revision, pending.content);
}

export function flushScheduledDrafts() {
  let ok = true;
  for (const chapterId of [...pendingDrafts.keys()]) {
    if (!flushScheduledDraft(chapterId)) ok = false;
  }
  return ok;
}

export function clearLocalDraftIfCurrent(chapterId: string, revision: number) {
  if (!chapterId || currentRevision(chapterId) !== revision) return false;
  const pending = pendingDrafts.get(chapterId);
  if (pending) {
    window.clearTimeout(pending.timer);
    pendingDrafts.delete(chapterId);
  }
  revisions.delete(chapterId);
  if (typeof window === "undefined") return true;
  try {
    window.localStorage.removeItem(draftStorageKey(chapterId));
  } catch {
    return false;
  }
  return true;
}

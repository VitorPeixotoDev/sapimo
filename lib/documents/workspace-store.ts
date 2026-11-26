"use client";

import {
  DEFAULT_DOCUMENT_WORKSPACE,
  sanitizeDocumentWorkspace,
  sanitizeReadingPlace,
  type DocumentWorkspace,
  type ReadingPlace,
} from "@/lib/documents/workspace";
import { updateDocumentWorkspace } from "@/src/actions/documents";

const AUTOSAVE_MS = 800;
const cache = new Map<string, DocumentWorkspace>();
const seeds = new Map<string, DocumentWorkspace>();
const listeners = new Map<string, Set<() => void>>();
const pending = new Map<string, DocumentWorkspace>();
const persistTimers = new Map<string, ReturnType<typeof setTimeout>>();
const readingPlaceUnsynced = new Set<string>();

function notify(documentId: string) {
  listeners.get(documentId)?.forEach((callback) => callback());
}

async function persistToServer(documentId: string, workspace: DocumentWorkspace) {
  try {
    const result = await updateDocumentWorkspace(documentId, workspace);
    if (!result.ok) {
      pending.set(documentId, workspace);
    }
  } catch {
    pending.set(documentId, workspace);
  }
}

function schedulePersist(documentId: string, workspace: DocumentWorkspace) {
  pending.set(documentId, workspace);
  const existing = persistTimers.get(documentId);
  if (existing) clearTimeout(existing);

  persistTimers.set(
    documentId,
    setTimeout(() => {
      persistTimers.delete(documentId);
      const next = pending.get(documentId);
      if (!next) return;
      pending.delete(documentId);
      void persistToServer(documentId, next);
    }, AUTOSAVE_MS),
  );
}

export function seedDocumentWorkspace(
  documentId: string,
  workspace: DocumentWorkspace | null | undefined,
) {
  if (typeof window === "undefined") return;
  if (cache.has(documentId)) return;
  seeds.set(documentId, sanitizeDocumentWorkspace(workspace));
}

export function subscribeDocumentWorkspace(
  documentId: string,
  onStoreChange: () => void,
) {
  let set = listeners.get(documentId);
  if (!set) {
    set = new Set();
    listeners.set(documentId, set);
  }
  set.add(onStoreChange);

  function onLeave() {
    flushDocumentWorkspace(documentId);
  }

  function onVisibility() {
    if (document.visibilityState === "hidden") onLeave();
  }

  window.addEventListener("pagehide", onLeave);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    set.delete(onStoreChange);
    window.removeEventListener("pagehide", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

export function getDocumentWorkspace(
  documentId: string,
  initial?: DocumentWorkspace | null,
): DocumentWorkspace {
  const cached = cache.get(documentId);
  if (cached) return cached;

  const seeded = sanitizeDocumentWorkspace(
    initial ?? seeds.get(documentId) ?? DEFAULT_DOCUMENT_WORKSPACE,
  );
  cache.set(documentId, seeded);
  return seeded;
}

export function patchDocumentWorkspace(
  documentId: string,
  patch: Partial<DocumentWorkspace>,
) {
  const current = getDocumentWorkspace(documentId);
  const next = sanitizeDocumentWorkspace({
    sapienteRuns: patch.sapienteRuns
      ? { ...current.sapienteRuns, ...patch.sapienteRuns }
      : current.sapienteRuns,
    sapienteCollapsed: patch.sapienteCollapsed
      ? { ...current.sapienteCollapsed, ...patch.sapienteCollapsed }
      : current.sapienteCollapsed,
    annotationsOpen:
      patch.annotationsOpen === undefined
        ? current.annotationsOpen
        : patch.annotationsOpen,
    pageSetup: patch.pageSetup
      ? { ...current.pageSetup, ...patch.pageSetup }
      : current.pageSetup,
    readingPlace:
      patch.readingPlace === undefined ? current.readingPlace : patch.readingPlace,
  });
  if (sameWorkspace(current, next)) return current;
  cache.set(documentId, next);
  schedulePersist(documentId, next);
  notify(documentId);
  return next;
}

function sameWorkspace(current: DocumentWorkspace, next: DocumentWorkspace) {
  return JSON.stringify(current) === JSON.stringify(next);
}

function sameReadingSpot(current: ReadingPlace | null, next: ReadingPlace) {
  if (!current) return false;
  return (
    current.chapterId === next.chapterId &&
    current.from === next.from &&
    current.to === next.to &&
    current.scrollTop === next.scrollTop
  );
}

const READING_PLACE_PREFIX = "sapimo:reading-place:";

export function rememberReadingPlace(
  documentId: string,
  place: ReadingPlace,
  options?: { persist?: boolean },
) {
  const safe = sanitizeReadingPlace(place);
  if (!safe) return;
  const current = getDocumentWorkspace(documentId);
  if (sameReadingSpot(current.readingPlace, safe)) return;
  const next = sanitizeDocumentWorkspace({ ...current, readingPlace: safe });
  cache.set(documentId, next);
  try {
    localStorage.setItem(`${READING_PLACE_PREFIX}${documentId}`, JSON.stringify(safe));
  } catch {
    // The server copy still lands on the next flush.
  }
  if (options?.persist === false) {
    if (persistTimers.has(documentId)) pending.set(documentId, next);
    else readingPlaceUnsynced.add(documentId);
    return;
  }
  readingPlaceUnsynced.delete(documentId);
  schedulePersist(documentId, next);
}

export function readRememberedReadingPlace(documentId: string): ReadingPlace | null {
  const remote = getDocumentWorkspace(documentId).readingPlace;
  let local: ReadingPlace | null = null;
  try {
    local = sanitizeReadingPlace(
      JSON.parse(localStorage.getItem(`${READING_PLACE_PREFIX}${documentId}`) ?? "null"),
    );
  } catch {
    local = null;
  }
  if (!local) return remote;
  if (!remote) return local;
  return local.at >= remote.at ? local : remote;
}

export function flushDocumentWorkspace(documentId: string) {
  const timer = persistTimers.get(documentId);
  if (timer) {
    clearTimeout(timer);
    persistTimers.delete(documentId);
  }

  const next = pending.get(documentId);
  if (next) {
    pending.delete(documentId);
    readingPlaceUnsynced.delete(documentId);
    void persistToServer(documentId, next);
    return;
  }
  if (!readingPlaceUnsynced.has(documentId)) return;
  readingPlaceUnsynced.delete(documentId);
  const current = cache.get(documentId);
  if (current) void persistToServer(documentId, current);
}

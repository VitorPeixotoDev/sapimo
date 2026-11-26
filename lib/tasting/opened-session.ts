"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "sapimo:opened-tastings";
const EMPTY_IDS: ReadonlySet<string> = new Set();

let ids: ReadonlySet<string> = EMPTY_IDS;
let loaded = false;
const listeners = new Set<() => void>();

function readStoredIds() {
  if (typeof window === "undefined") return EMPTY_IDS;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return EMPTY_IDS;
    return new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    return EMPTY_IDS;
  }
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  ids = readStoredIds();
}

function notify() {
  for (const listener of listeners) listener();
}

export function markTastingOpenedInSession(chapterId: string) {
  if (!chapterId || typeof window === "undefined") return;
  ensureLoaded();
  if (ids.has(chapterId)) return;
  const next = new Set(ids);
  next.add(chapterId);
  ids = next;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // A memória da aba continua valendo se o navegador recusar o storage.
  }
  notify();
}

export function useTastingIsNew(chapterId: string, viewed: boolean) {
  const [opened, setOpened] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    ensureLoaded();
    const sync = () => setOpened(ids.has(chapterId));
    sync();
    setReady(true);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, [chapterId]);

  return ready && !viewed && !opened;
}

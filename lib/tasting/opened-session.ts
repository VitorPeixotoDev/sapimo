"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "sapimo:opened-tastings";
const EMPTY_IDS: ReadonlySet<string> = new Set();

let ids: ReadonlySet<string> = EMPTY_IDS;
let loaded = false;
const listeners = new Set<() => void>();

function loadOpenedTastings() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return;
    const next = parsed.filter((id): id is string => typeof id === "string");
    if (next.length === 0) return;
    ids = new Set(next);
  } catch {
    ids = new Set();
  }
}

function notify() {
  for (const listener of listeners) listener();
}

function subscribeOpenedTastings(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getOpenedSnapshot() {
  return ids;
}

function getServerOpenedSnapshot() {
  return EMPTY_IDS;
}

export function isTastingOpenedInSession(chapterId: string) {
  loadOpenedTastings();
  return ids.has(chapterId);
}

export function markTastingOpenedInSession(chapterId: string) {
  loadOpenedTastings();
  if (!chapterId || ids.has(chapterId)) return;
  const next = new Set(ids);
  next.add(chapterId);
  ids = next;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // A sessão continua valendo mesmo se o navegador recusar o storage.
  }
  notify();
}

export function useTastingIsNew(chapterId: string) {
  const opened = useSyncExternalStore(
    subscribeOpenedTastings,
    getOpenedSnapshot,
    getServerOpenedSnapshot,
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadOpenedTastings();
    setReady(true);
    notify();
  }, []);

  return ready && !opened.has(chapterId);
}

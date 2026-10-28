"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "sapimo:opened-tastings";

let ids = new Set<string>();
let loaded = false;
const listeners = new Set<() => void>();

function loadOpenedTastings() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return;
    ids = new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    ids = new Set();
  }
}

function notify() {
  for (const listener of listeners) listener();
}

export function isTastingOpenedInSession(chapterId: string) {
  loadOpenedTastings();
  return ids.has(chapterId);
}

export function markTastingOpenedInSession(chapterId: string) {
  loadOpenedTastings();
  if (!chapterId || ids.has(chapterId)) return;
  ids = new Set(ids);
  ids.add(chapterId);
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  notify();
}

function subscribeOpenedTastings(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTastingIsNew(chapterId: string) {
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    function sync() {
      setIsNew(!isTastingOpenedInSession(chapterId));
    }

    sync();
    return subscribeOpenedTastings(sync);
  }, [chapterId]);

  return isNew;
}

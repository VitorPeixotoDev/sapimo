"use client";

import { useEffect, useRef } from "react";
import type { JSONContent } from "@tiptap/react";
import { useDebouncedCallback } from "use-debounce";
import type { SaveState } from "@/components/editor/editor-status-bar";
import { persistChapterContent } from "@/lib/documents/chapter-cache";
import {
  flushScheduledDrafts,
  readLocalDraft,
  scheduleLocalDraft,
} from "@/lib/documents/draft-storage";

export const CHAPTER_CLOUD_SAVE_MS = 20_000;

type CloudSaveResult = {
  ok: boolean;
  synced: boolean;
};

export function useChapterCloudSave(
  setSaveState: (state: SaveState) => void,
  activeChapterId: string,
) {
  const setSaveStateRef = useRef(setSaveState);
  const activeChapterRef = useRef(activeChapterId);
  const inFlightRef = useRef(0);
  const pendingRef = useRef<{ chapterId: string; content: JSONContent } | null>(null);
  activeChapterRef.current = activeChapterId;

  useEffect(() => {
    setSaveStateRef.current = setSaveState;
  }, [setSaveState]);

  function settle(chapterId: string, result?: CloudSaveResult) {
    if (activeChapterRef.current !== chapterId) return;
    const draftRemains = Boolean(readLocalDraft(chapterId));
    if (!result?.ok) {
      setSaveStateRef.current(draftRemains ? "local" : "unsaved");
      return;
    }
    if (result.synced && !persistRef.current.isPending() && !draftRemains) {
      if (pendingRef.current?.chapterId === chapterId) pendingRef.current = null;
      setSaveStateRef.current("synced");
      return;
    }
    setSaveStateRef.current("local");
  }

  function runCloudSave(chapterId: string, content: JSONContent) {
    inFlightRef.current += 1;
    setSaveStateRef.current("syncing");
    return persistChapterContent(chapterId, content)
      .then((result) => settle(chapterId, result))
      .catch(() => settle(chapterId))
      .finally(() => {
        inFlightRef.current = Math.max(0, inFlightRef.current - 1);
      });
  }

  const persistChapter = useDebouncedCallback(
    (chapterId: string, content: JSONContent) => runCloudSave(chapterId, content),
    CHAPTER_CLOUD_SAVE_MS,
  );
  const persistRef = useRef(persistChapter);
  persistRef.current = persistChapter;

  const api = useRef({
    queueChapterSave(chapterId: string, content: JSONContent) {
      const stored = scheduleLocalDraft(chapterId, content);
      pendingRef.current = { chapterId, content };
      setSaveStateRef.current(stored ? "local" : "unsaved");
      persistRef.current(chapterId, content);
    },
    scheduleCloudSave(chapterId: string, content: JSONContent) {
      pendingRef.current = { chapterId, content };
      setSaveStateRef.current("local");
      persistRef.current(chapterId, content);
    },
    flushChapterSave() {
      if (persistRef.current.isPending()) {
        return persistRef.current.flush();
      }
      if (inFlightRef.current > 0) return;
      const pending = pendingRef.current;
      if (!pending) return;
      const draft = readLocalDraft(pending.chapterId);
      if (!draft) {
        pendingRef.current = null;
        return;
      }
      return runCloudSave(pending.chapterId, draft.content);
    },
  });

  useEffect(() => {
    function flush() {
      if (!flushScheduledDrafts()) setSaveStateRef.current("unsaved");
      api.current.flushChapterSave();
    }
    function onVisibility() {
      if (document.visibilityState === "hidden") flush();
    }

    window.addEventListener("blur", flush);
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      flush();
      window.removeEventListener("blur", flush);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return api.current;
}

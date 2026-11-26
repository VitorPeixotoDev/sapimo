"use client";

import { useEffect, useRef } from "react";
import type { Editor } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import {
  flushDocumentWorkspace,
  readRememberedReadingPlace,
  rememberReadingPlace,
} from "@/lib/documents/workspace-store";

export { readRememberedReadingPlace };

const heldUntil = new Map<string, number>();
let scrollRestoreStop: (() => void) | null = null;

export function holdReadingPlace(documentId: string, ms = 1600) {
  heldUntil.set(documentId, performance.now() + ms);
}

export function readingPlaceHeld(documentId: string) {
  return performance.now() < (heldUntil.get(documentId) ?? 0);
}

export function releaseReadingPlace(documentId: string) {
  heldUntil.set(documentId, 0);
}

export function cancelReadingPlaceRestore(documentId: string) {
  releaseReadingPlace(documentId);
  scrollRestoreStop?.();
}

export function editorScrollRoot(dom: HTMLElement | null) {
  const root = dom?.closest("[data-editor-scroll]");
  return root instanceof HTMLElement ? root : null;
}

function restoreScroll(scroller: HTMLElement, top: number, documentId: string) {
  scrollRestoreStop?.();
  let ignore = true;
  const apply = () => {
    ignore = true;
    scroller.scrollTop = top;
    window.requestAnimationFrame(() => {
      ignore = false;
    });
  };
  const onScroll = () => {
    if (ignore) return;
    if (Math.abs(scroller.scrollTop - top) > 32) {
      releaseReadingPlace(documentId);
      stop();
    }
  };
  const observer = new ResizeObserver(apply);
  observer.observe(scroller);
  scroller.addEventListener("scroll", onScroll, { passive: true });
  let timer = 0;

  function stop() {
    window.clearTimeout(timer);
    observer.disconnect();
    scroller.removeEventListener("scroll", onScroll);
    if (scrollRestoreStop === stop) scrollRestoreStop = null;
  }

  scrollRestoreStop = stop;
  apply();
  timer = window.setTimeout(stop, 1500);
}

export function restoreReadingPlace(
  editor: Editor,
  documentId: string,
  chapterId: string,
) {
  holdReadingPlace(documentId);
  const place = readRememberedReadingPlace(documentId);
  if (!place || place.chapterId !== chapterId || editor.isDestroyed) return false;

  const doc = editor.state.doc;
  const max = doc.content.size;
  if (max < 1) return false;
  const from = Math.max(1, Math.min(place.from, max));
  const to = Math.max(from, Math.min(place.to, max));
  let selection;
  try {
    selection =
      to === from
        ? TextSelection.near(doc.resolve(Math.min(from, max)), -1)
        : TextSelection.create(doc, from, to);
  } catch {
    return false;
  }

  editor.view.dispatch(
    editor.state.tr.setSelection(selection).setMeta("addToHistory", false),
  );
  const scroller = editorScrollRoot(editor.view.dom);
  if (scroller) restoreScroll(scroller, place.scrollTop, documentId);
  return true;
}

export function usePersistReadingPlace(
  documentId: string,
  chapterId: string,
  editor: Editor | null,
  persist = true,
) {
  const chapterRef = useRef(chapterId);
  const persistRef = useRef(persist);
  persistRef.current = persist;

  useEffect(() => {
    chapterRef.current = chapterId;
  }, [chapterId]);

  useEffect(() => {
    if (!persist) return;
    flushDocumentWorkspace(documentId);
  }, [documentId, persist]);

  useEffect(() => {
    if (!editor) return;
    const instance = editor;
    let timer = 0;
    let latest: {
      chapterId: string;
      from: number;
      to: number;
      scrollTop: number;
      at: number;
    } | null = null;

    const note = () => {
      if (instance.isDestroyed || readingPlaceHeld(documentId)) return;
      const { from, to } = instance.state.selection;
      latest = {
        chapterId: chapterRef.current,
        from,
        to,
        scrollTop: editorScrollRoot(instance.view.dom)?.scrollTop ?? latest?.scrollTop ?? 0,
        at: Date.now(),
      };
    };
    const publish = () => {
      if (!latest) return;
      rememberReadingPlace(documentId, latest, { persist: persistRef.current });
    };
    const schedule = () => {
      note();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (readingPlaceHeld(documentId)) {
          schedule();
          return;
        }
        note();
        publish();
      }, 300);
    };
    const flush = () => {
      window.clearTimeout(timer);
      releaseReadingPlace(documentId);
      note();
      publish();
      flushDocumentWorkspace(documentId);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };

    instance.on("selectionUpdate", schedule);
    const scroller = editorScrollRoot(instance.view.dom);
    scroller?.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);

    return () => {
      window.clearTimeout(timer);
      instance.off("selectionUpdate", schedule);
      scroller?.removeEventListener("scroll", schedule);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      if (!instance.isDestroyed && !readingPlaceHeld(documentId)) {
        note();
        publish();
        flushDocumentWorkspace(documentId);
      }
    };
  }, [documentId, editor]);
}

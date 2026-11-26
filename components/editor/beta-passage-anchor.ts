"use client";

import { useEffect, useRef } from "react";
import type { Editor } from "@tiptap/react";
import { selectFindMatch } from "@/lib/editor/find-replace";
import { locateQuote } from "@/lib/editor/quote-anchor";
import { cancelReadingPlaceRestore } from "@/lib/editor/reading-place";

export type BetaPassageAnchor = {
  chapterId: string;
  quote: string;
};

export function useBetaPassageAnchor({
  editor,
  documentId,
  activeNodeId,
  passage,
  ready,
  onDone,
}: {
  editor: Editor | null;
  documentId: string;
  activeNodeId: string;
  passage: BetaPassageAnchor | null;
  ready: boolean;
  onDone: () => void;
}) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!ready || !passage || !editor || editor.isDestroyed) return;
    if (passage.chapterId !== activeNodeId) return;

    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (cancelled || editor.isDestroyed) return;
        cancelReadingPlaceRestore(documentId);
        const match = locateQuote(editor.state.doc, passage.quote);
        try {
          if (match) selectFindMatch(editor, match);
          else editor.commands.focus("start");
        } catch {
          editor.commands.focus();
        }
        onDoneRef.current();
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [activeNodeId, documentId, editor, passage, ready]);
}

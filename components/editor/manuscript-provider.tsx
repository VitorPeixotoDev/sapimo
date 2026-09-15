"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { JSONContent } from "@tiptap/react";
import type { OwnedDocument } from "@/lib/documents/types";
import {
  addDocumentNode,
  findDocumentNode,
  fromStoredManuscript,
  getActiveDocument,
  getProjectTemplate,
  renameNode as renameManuscriptNode,
  toStructure,
  updateNodeContent,
  type ManuscriptContent,
  type ManuscriptDocumentNode,
  type ManuscriptNode,
} from "@/lib/manuscript";
import {
  getChapterContent,
  updateChapterContent,
  updateManuscriptStructure,
} from "@/src/actions/documents";
import { setChapterTasting } from "@/src/actions/tasting";
import { seedDocumentWorkspace } from "@/lib/documents/workspace-store";
import {
  persistChapterContent,
  rememberChapterContent,
  recalledChapterContent,
  chapterHasLocalEdits,
  toPlainJSONContent,
} from "@/lib/documents/chapter-cache";
import { localDateKey } from "@/lib/writing-activity";
import { stripInvalidAnnotationMarksFromJSON } from "@/lib/editor/annotation";

type ManuscriptContextValue = {
  nodes: ManuscriptNode[];
  templateName?: string;
  activeNodeId: string;
  activeDocument: ManuscriptDocumentNode | null;
  tastingChapterIds: Set<string>;
  selectNode: (nodeId: string) => void;
  addChapter: (folderId: string | null) => string | null;
  renameNode: (nodeId: string, title: string) => void;
  saveActiveContent: (content: JSONContent) => void;
  setChapterAvailableForTasting: (
    chapterId: string,
    available: boolean,
  ) => Promise<{ ok: boolean; tasting: boolean; error?: string; truncated?: boolean }>;
  registerContentSource: (source: () => JSONContent) => () => void;
  registerCancelSave: (cancel: () => void) => () => void;
};

const ManuscriptContext = createContext<ManuscriptContextValue | null>(null);

export function ManuscriptProvider({
  document,
  children,
}: {
  document: OwnedDocument;
  children: ReactNode;
}) {
  seedDocumentWorkspace(document.id, document.workspace);
  for (const [chapterId, content] of Object.entries(document.chapters)) {
    if (!recalledChapterContent(chapterId)) {
      rememberChapterContent(chapterId, content);
    }
  }
  const [manuscript, setManuscript] = useState<ManuscriptContent>(() =>
    fromStoredManuscript(document.structure, document.chapters),
  );
  const manuscriptRef = useRef(manuscript);
  const contentSourceRef = useRef<(() => JSONContent) | null>(null);
  const cancelSaveRef = useRef<(() => void) | null>(null);
  const loadedChaptersRef = useRef(new Set(Object.keys(document.chapters)));
  const selectGenerationRef = useRef(0);
  const [tastingChapterIds, setTastingChapterIds] = useState(
    () => new Set(document.tastingChapterIds ?? []),
  );

  const persistStructure = useCallback(
    (next: ManuscriptContent) => {
      void updateManuscriptStructure(document.id, toStructure(next));
    },
    [document.id],
  );

  const persistChapter = useCallback((chapterId: string, content: JSONContent) => {
    persistChapterContent(chapterId, content);
  }, []);

  const flushCurrent = useCallback(() => {
    const current = manuscriptRef.current;
    const source = contentSourceRef.current;
    if (!source) return current;
    try {
      return updateNodeContent(current, current.activeNodeId, source());
    } catch {
      return current;
    }
  }, []);

  const selectNode = useCallback(
    (nodeId: string) => {
      cancelSaveRef.current?.();
      const flushed = flushCurrent();
      const currentActive = getActiveDocument(flushed);
      if (currentActive) {
        persistChapter(currentActive.id, currentActive.content);
      }

      if (nodeId === flushed.activeNodeId) {
        manuscriptRef.current = flushed;
        setManuscript(flushed);
        return;
      }

      const generation = ++selectGenerationRef.current;
      const next: ManuscriptContent = { ...flushed, activeNodeId: nodeId };
      persistStructure(next);

      if (loadedChaptersRef.current.has(nodeId)) {
        manuscriptRef.current = next;
        setManuscript(next);
        return;
      }

      void (async () => {
        const result = await getChapterContent(nodeId);
        if (selectGenerationRef.current !== generation) return;

        loadedChaptersRef.current.add(nodeId);
        const cached = recalledChapterContent(nodeId);
        const incoming =
          chapterHasLocalEdits(nodeId) && cached
            ? cached
            : (result.content ?? cached);
        const hydrated = incoming
          ? updateNodeContent(next, nodeId, incoming)
          : next;
        manuscriptRef.current = hydrated;
        setManuscript(hydrated);
      })();
    },
    [flushCurrent, persistChapter, persistStructure],
  );

  const saveActiveContent = useCallback((content: JSONContent) => {
    const next = updateNodeContent(
      manuscriptRef.current,
      manuscriptRef.current.activeNodeId,
      content,
    );
    manuscriptRef.current = next;
    rememberChapterContent(next.activeNodeId, content, { dirty: true });
  }, []);

  const addChapter = useCallback(
    (folderId: string | null) => {
      cancelSaveRef.current?.();
      const flushed = flushCurrent();
      const currentActive = getActiveDocument(flushed);
      if (currentActive) {
        persistChapter(currentActive.id, currentActive.content);
      }

      const created = addDocumentNode(flushed, folderId);
      if (!created) return null;

      loadedChaptersRef.current.add(created.node.id);
      manuscriptRef.current = created.manuscript;
      setManuscript(created.manuscript);
      persistStructure(created.manuscript);
      return created.node.id;
    },
    [flushCurrent, persistChapter, persistStructure],
  );

  const renameNode = useCallback(
    (nodeId: string, title: string) => {
      const next = renameManuscriptNode(manuscriptRef.current, nodeId, title);
      manuscriptRef.current = next;
      setManuscript(next);
      persistStructure(next);
    },
    [persistStructure],
  );

  const persistLatestChapter = useCallback(async (chapterId: string) => {
    const current = manuscriptRef.current;
    let content: JSONContent | undefined;

    if (chapterId === current.activeNodeId) {
      const flushed = flushCurrent();
      manuscriptRef.current = flushed;
      setManuscript(flushed);
      content = findDocumentNode(flushed.nodes, chapterId)?.content;
    } else if (chapterHasLocalEdits(chapterId)) {
      content = recalledChapterContent(chapterId);
    }

    if (!content) return;

    const json = toPlainJSONContent(content);
    if (!json) return;
    const sanitized = stripInvalidAnnotationMarksFromJSON(json);
    rememberChapterContent(chapterId, sanitized, { dirty: true });
    await updateChapterContent(
      chapterId,
      JSON.stringify(sanitized),
      localDateKey(),
    );
  }, [flushCurrent]);

  const setChapterAvailableForTasting = useCallback(
    async (chapterId: string, available: boolean) => {
      cancelSaveRef.current?.();
      if (available) {
        await persistLatestChapter(chapterId);
      }

      const result = await setChapterTasting(chapterId, available);
      if (result.ok) {
        setTastingChapterIds((current) => {
          const next = new Set(current);
          if (result.tasting) next.add(chapterId);
          else next.delete(chapterId);
          return next;
        });
      }
      return result;
    },
    [persistLatestChapter],
  );

  const registerContentSource = useCallback((source: () => JSONContent) => {
    contentSourceRef.current = source;
    return () => {
      if (contentSourceRef.current === source) {
        contentSourceRef.current = null;
      }
    };
  }, []);

  const registerCancelSave = useCallback((cancel: () => void) => {
    cancelSaveRef.current = cancel;
    return () => {
      if (cancelSaveRef.current === cancel) {
        cancelSaveRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    function onLeave() {
      const latest = flushCurrent();
      const active = getActiveDocument(latest);
      if (active) {
        persistChapterContent(active.id, active.content);
      }
    }

    function onVisibility() {
      if (globalThis.document.visibilityState === "hidden") onLeave();
    }

    window.addEventListener("pagehide", onLeave);
    window.document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("pagehide", onLeave);
      window.document.removeEventListener("visibilitychange", onVisibility);
      onLeave();
    };
  }, [document.id, flushCurrent]);

  const activeDocument = getActiveDocument(manuscript);
  const templateName = getProjectTemplate(manuscript.templateId)?.name;

  const value = useMemo(
    () => ({
      nodes: manuscript.nodes,
      templateName,
      activeNodeId: manuscript.activeNodeId,
      activeDocument,
      tastingChapterIds,
      selectNode,
      addChapter,
      renameNode,
      saveActiveContent,
      setChapterAvailableForTasting,
      registerContentSource,
      registerCancelSave,
    }),
    [
      manuscript.nodes,
      manuscript.activeNodeId,
      templateName,
      activeDocument,
      tastingChapterIds,
      selectNode,
      addChapter,
      renameNode,
      saveActiveContent,
      setChapterAvailableForTasting,
      registerContentSource,
      registerCancelSave,
    ],
  );

  return (
    <ManuscriptContext.Provider value={value}>
      {children}
    </ManuscriptContext.Provider>
  );
}

export function useManuscript() {
  const context = useContext(ManuscriptContext);
  if (!context) {
    throw new Error("useManuscript deve ser usado dentro de ManuscriptProvider.");
  }
  return context;
}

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
  addFolderNode,
  collectDocumentIds,
  collectFolderIds,
  collectNodeTitles,
  deleteNode as deleteManuscriptNode,
  findDocumentNode,
  findFolder,
  findNode,
  fromStoredManuscript,
  getActiveDocument,
  getProjectTemplate,
  getTemplateStyle,
  isFreeLayout,
  moveNode as moveManuscriptNode,
  renameNode as renameManuscriptNode,
  setFolderActLabel,
  toStructure,
  updateNodeContent,
  type ManuscriptContent,
  type ManuscriptDocumentNode,
  type ManuscriptNode,
} from "@/lib/manuscript";
import { readLocalDraft } from "@/lib/documents/draft-storage";
import {
  getChapterContent,
  listChapterMeasures,
  updateManuscriptStructure,
  updateOwnedDocument,
} from "@/src/actions/documents";
import {
  measureTastingChapter,
  type TastingMeasure,
} from "@/lib/tasting/measure";
import {
  publishTastingPassage,
  publishTastingSelection,
  setChapterTasting,
  setSectionTasting,
  withdrawTasting,
} from "@/src/actions/tasting";
import { seedDocumentWorkspace } from "@/lib/documents/workspace-store";
import type { TastingPublishInput } from "@/lib/tasting/audience";
import { isUntitledChapterTitle, tastingTitleIssue } from "@/lib/tasting/titles";
import {
  persistChapterContent,
  rememberChapterContent,
  recalledChapterContent,
  chapterHasLocalEdits,
} from "@/lib/documents/chapter-cache";

export type TastingPickMode = "single" | "many";

type ManuscriptContextValue = {
  nodes: ManuscriptNode[];
  templateName?: string;
  freeLayout: boolean;
  activeNodeId: string;
  activeDocument: ManuscriptDocumentNode | null;
  tastingChapterIds: Set<string>;
  tastingPick: boolean;
  tastingPickMode: TastingPickMode | null;
  setTastingPickMode: (mode: TastingPickMode) => void;
  tastingSelection: Set<string>;
  toggleTastingSelection: (chapterId: string) => void;
  markAllTastingChapters: () => void;
  clearTastingSelection: () => void;
  publishTastingSelection: (input: TastingPublishInput) => Promise<{
    ok: boolean;
    truncated?: boolean;
    error?: string;
  }>;
  publishTastingPassage: (
    content: JSONContent,
    input: TastingPublishInput,
  ) => Promise<{ ok: boolean; error?: string }>;
  withdrawTasting: (
    scope?: "all" | "bundle",
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleTastingPick: () => void;
  closeTastingPick: () => void;
  documentTitle: string;
  setDocumentTitle: (title: string) => void;
  chapterMeasures: Record<string, TastingMeasure>;
  measuresReady: boolean;
  reportChapterMeasure: (chapterId: string, content: JSONContent) => void;
  selectNode: (nodeId: string) => void;
  addChapter: (folderId: string | null) => string | null;
  addSection: () => string | null;
  moveNode: (nodeId: string, parentId: string | null, index: number) => boolean;
  deleteNode: (nodeId: string) => { ok: boolean; error?: string };
  renameNode: (nodeId: string, title: string) => void;
  setSectionActLabel: (folderId: string, actLabel: string | null) => void;
  saveActiveContent: (content: JSONContent) => void;
  applyChapterContents: (updates: Record<string, JSONContent>) => void;
  setChapterAvailableForTasting: (
    chapterId: string,
    available: boolean,
    input?: TastingPublishInput,
  ) => Promise<{ ok: boolean; tasting: boolean; error?: string; truncated?: boolean }>;
  setSectionAvailableForTasting: (
    folderId: string,
    available: boolean,
    input?: TastingPublishInput,
  ) => Promise<{ ok: boolean; tasting: boolean; error?: string; truncated?: boolean }>;
  registerContentSource: (source: () => JSONContent) => () => void;
  registerCancelSave: (cancel: () => void | Promise<void>) => () => void;
};

const ManuscriptContext = createContext<ManuscriptContextValue | null>(null);

export function eligibleTastingChapterIds(
  nodes: ManuscriptNode[],
  measures: Record<string, TastingMeasure>,
) {
  const ids: string[] = [];

  function walk(list: ManuscriptNode[]) {
    for (const node of list) {
      if (node.type === "folder") {
        walk(node.children);
        continue;
      }
      const measure = measures[node.id];
      if (!measure || measure.words <= 0) continue;
      if (tastingTitleIssue(node.title)) continue;
      ids.push(node.id);
    }
  }

  walk(nodes);
  return ids;
}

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
  const cancelSaveRef = useRef<(() => void | Promise<void>) | null>(null);
  const loadedChaptersRef = useRef(new Set(Object.keys(document.chapters)));
  const selectGenerationRef = useRef(0);
  const [tastingChapterIds, setTastingChapterIds] = useState(
    () => new Set(document.tastingChapterIds ?? []),
  );
  const [tastingPick, setTastingPick] = useState(false);
  const [tastingPickMode, setTastingPickModeState] = useState<TastingPickMode | null>(
    null,
  );
  const [tastingSelection, setTastingSelection] = useState<Set<string>>(
    () => new Set(),
  );
  const [documentTitle, setDocumentTitleState] = useState(document.title);
  const documentTitleRef = useRef(document.title);
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [chapterMeasures, setChapterMeasures] = useState<
    Record<string, TastingMeasure>
  >({});
  const [measuresReady, setMeasuresReady] = useState(false);

  const closeTastingPick = useCallback(() => {
    setTastingPick(false);
    setTastingPickModeState(null);
    setTastingSelection(new Set());
  }, []);

  const toggleTastingPick = useCallback(() => {
    setTastingPick((open) => {
      if (open) {
        setTastingPickModeState(null);
        setTastingSelection(new Set());
        return false;
      }
      setTastingPickModeState("many");
      setTastingSelection(new Set());
      return true;
    });
  }, []);

  const markAllTastingChapters = useCallback(() => {
    setTastingSelection(
      new Set(eligibleTastingChapterIds(manuscript.nodes, chapterMeasures)),
    );
  }, [chapterMeasures, manuscript.nodes]);

  const clearTastingSelection = useCallback(() => {
    setTastingSelection(new Set());
  }, []);

  const setTastingPickMode = useCallback((mode: TastingPickMode) => {
    setTastingPickModeState(mode);
    if (mode === "single") {
      const activeId = manuscriptRef.current.activeNodeId;
      setTastingSelection((current) =>
        current.has(activeId) ? new Set([activeId]) : new Set(),
      );
    }
  }, []);

  const toggleTastingSelection = useCallback((chapterId: string) => {
    setTastingSelection((current) => {
      const next = new Set(current);
      if (next.has(chapterId)) {
        next.delete(chapterId);
        return next;
      }
      if (tastingPickMode === "single") return new Set([chapterId]);
      next.add(chapterId);
      return next;
    });
  }, [tastingPickMode]);

  const setDocumentTitle = useCallback(
    (title: string) => {
      documentTitleRef.current = title;
      setDocumentTitleState(title);
      if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
      titleTimerRef.current = setTimeout(() => {
        titleTimerRef.current = null;
        void updateOwnedDocument(document.id, {
          title: documentTitleRef.current,
        });
      }, 400);
    },
    [document.id],
  );

  const flushDocumentTitle = useCallback(async () => {
    if (titleTimerRef.current) {
      clearTimeout(titleTimerRef.current);
      titleTimerRef.current = null;
    }
    await updateOwnedDocument(document.id, { title: documentTitleRef.current });
  }, [document.id]);

  useEffect(() => {
    return () => {
      if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!tastingPick) return;
    let cancelled = false;

    void listChapterMeasures(document.id)
      .then(({ measures }) => {
        if (cancelled) return;
        setChapterMeasures((current) => {
          const next = { ...current };
          const activeId = manuscriptRef.current.activeNodeId;
          for (const measure of measures) {
            if (measure.id === activeId && current[measure.id]) continue;
            const cached = recalledChapterContent(measure.id);
            next[measure.id] = cached
              ? measureTastingChapter(cached)
              : {
                  characters: measure.characters,
                  words: measure.words,
                  publishableCharacters: measure.publishableCharacters,
                  fitsEntirely: measure.fitsEntirely,
                };
          }
          return next;
        });
        setMeasuresReady(true);
      })
      .catch(() => {
        if (!cancelled) setMeasuresReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [document.id, tastingPick]);

  const reportChapterMeasure = useCallback((chapterId: string, content: JSONContent) => {
    if (!chapterId) return;
    const next = measureTastingChapter(content);
    setChapterMeasures((current) => {
      const previous = current[chapterId];
      if (
        previous &&
        previous.characters === next.characters &&
        previous.words === next.words &&
        previous.publishableCharacters === next.publishableCharacters &&
        previous.fitsEntirely === next.fitsEntirely
      ) {
        return current;
      }
      return { ...current, [chapterId]: next };
    });
  }, []);

  const persistStructure = useCallback(
    (next: ManuscriptContent) => {
      void updateManuscriptStructure(document.id, toStructure(next));
    },
    [document.id],
  );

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

      if (nodeId === flushed.activeNodeId) {
        manuscriptRef.current = flushed;
        setManuscript(flushed);
        return;
      }

      const generation = ++selectGenerationRef.current;
      const next: ManuscriptContent = { ...flushed, activeNodeId: nodeId };
      persistStructure(next);

      const draft = readLocalDraft(nodeId);
      const cached = recalledChapterContent(nodeId);
      if (draft || cached || loadedChaptersRef.current.has(nodeId)) {
        loadedChaptersRef.current.add(nodeId);
        const content = draft?.content ?? cached;
        const hydrated = content ? updateNodeContent(next, nodeId, content) : next;
        manuscriptRef.current = hydrated;
        setManuscript(hydrated);
        return;
      }

      void (async () => {
        const result = await getChapterContent(nodeId);
        if (selectGenerationRef.current !== generation) return;

        loadedChaptersRef.current.add(nodeId);
        const localDraft = readLocalDraft(nodeId);
        const remembered = recalledChapterContent(nodeId);
        const incoming =
          localDraft?.content ??
          (chapterHasLocalEdits(nodeId) && remembered
            ? remembered
            : (result.content ?? remembered));
        const hydrated = incoming
          ? updateNodeContent(next, nodeId, incoming)
          : next;
        manuscriptRef.current = hydrated;
        setManuscript(hydrated);
      })();
    },
    [flushCurrent, persistStructure],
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

  const applyChapterContents = useCallback(
    (updates: Record<string, JSONContent>) => {
      let next = manuscriptRef.current;
      for (const [chapterId, content] of Object.entries(updates)) {
        if (!chapterId || !content) continue;
        next = updateNodeContent(next, chapterId, content);
        rememberChapterContent(chapterId, content);
        loadedChaptersRef.current.add(chapterId);
      }
      manuscriptRef.current = next;
      setManuscript(next);
    },
    [],
  );

  const addChapter = useCallback(
    (folderId: string | null) => {
      cancelSaveRef.current?.();
      const flushed = flushCurrent();

      const created = addDocumentNode(flushed, folderId);
      if (!created) return null;

      loadedChaptersRef.current.add(created.node.id);
      manuscriptRef.current = created.manuscript;
      setManuscript(created.manuscript);
      persistStructure(created.manuscript);
      return created.node.id;
    },
    [flushCurrent, persistStructure],
  );

  const addSection = useCallback(() => {
    cancelSaveRef.current?.();
    const flushed = flushCurrent();

    const created = addFolderNode(flushed);
    if (!created) return null;

    loadedChaptersRef.current.add(created.node.id);
    manuscriptRef.current = created.manuscript;
    setManuscript(created.manuscript);
    persistStructure(created.manuscript);
    return created.folder.id;
  }, [flushCurrent, persistStructure]);

  const moveNode = useCallback(
    (nodeId: string, parentId: string | null, index: number) => {
      const flushed = flushCurrent();
      const next = moveManuscriptNode(flushed, nodeId, parentId, index);
      if (!next || next === flushed) return false;

      manuscriptRef.current = next;
      setManuscript(next);
      persistStructure(next);
      return true;
    },
    [flushCurrent, persistStructure],
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      cancelSaveRef.current?.();
      const flushed = flushCurrent();
      const target = findNode(flushed.nodes, nodeId);
      if (!target) {
        return { ok: false, error: "Não foi possível encontrar o item." };
      }

      const removing = new Set<string>([nodeId]);
      if (target.type === "folder") {
        for (const id of collectDocumentIds(target.children)) removing.add(id);
        for (const id of collectFolderIds(target.children)) removing.add(id);
      }

      const next = deleteManuscriptNode(flushed, nodeId);
      if (!next) {
        return {
          ok: false,
          error: "É preciso manter pelo menos um capítulo no original.",
        };
      }

      manuscriptRef.current = next;
      setManuscript(next);
      persistStructure(next);
      setTastingChapterIds((current) => {
        let changed = false;
        const copy = new Set(current);
        for (const id of removing) {
          if (copy.delete(id)) changed = true;
        }
        return changed ? copy : current;
      });
      return { ok: true };
    },
    [flushCurrent, persistStructure],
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

  const setSectionActLabel = useCallback(
    (folderId: string, actLabel: string | null) => {
      const next = setFolderActLabel(manuscriptRef.current, folderId, actLabel);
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
    } else {
      content =
        readLocalDraft(chapterId)?.content ??
        (chapterHasLocalEdits(chapterId) ? recalledChapterContent(chapterId) : undefined);
    }

    if (!content) return;
    await persistChapterContent(chapterId, content);
  }, [flushCurrent]);

  const setChapterAvailableForTasting = useCallback(
    async (chapterId: string, available: boolean, input?: TastingPublishInput) => {
      const activeSave = cancelSaveRef.current?.();
      if (available) {
        await flushDocumentTitle();
        await updateManuscriptStructure(
          document.id,
          toStructure(manuscriptRef.current),
        );
        if (activeSave) await activeSave;
        else await persistLatestChapter(chapterId);
      }

      const result = await setChapterTasting(chapterId, available, input);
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
    [document.id, flushDocumentTitle, persistLatestChapter],
  );

  const setSectionAvailableForTasting = useCallback(
    async (folderId: string, available: boolean, input?: TastingPublishInput) => {
      const activeId = manuscriptRef.current.activeNodeId;
      const activeSave = cancelSaveRef.current?.();
      if (available) {
        await flushDocumentTitle();
        await updateManuscriptStructure(
          document.id,
          toStructure(manuscriptRef.current),
        );
        if (activeSave) await activeSave;
        const folder = findFolder(manuscriptRef.current.nodes, folderId);
        const childIds = folder ? collectDocumentIds(folder.children) : [];
        for (const childId of childIds) {
          if (activeSave && childId === activeId) continue;
          await persistLatestChapter(childId);
        }
      }

      const result = await setSectionTasting(document.id, folderId, available, input);
      if (result.ok) {
        setTastingChapterIds((current) => {
          const next = new Set(current);
          if (result.tasting) next.add(folderId);
          else next.delete(folderId);
          return next;
        });
      }
      return result;
    },
    [document.id, flushDocumentTitle, persistLatestChapter],
  );

  const publishPickedTasting = useCallback(async (input: TastingPublishInput) => {
    const chapterIds = [...tastingSelection];
    await flushDocumentTitle();
    await updateManuscriptStructure(
      document.id,
      toStructure(manuscriptRef.current),
    );
    const activeSave = cancelSaveRef.current?.();
    if (activeSave) await activeSave;
    for (const chapterId of chapterIds) {
      await persistLatestChapter(chapterId);
    }

    const result = await publishTastingSelection(document.id, chapterIds, input);
    if (result.ok && result.publishedId) {
      setTastingChapterIds((current) => {
        const next = new Set(current);
        for (const id of result.removedIds) next.delete(id);
        next.add(result.publishedId!);
        return next;
      });
    }
    return result;
  }, [document.id, flushDocumentTitle, persistLatestChapter, tastingSelection]);

  const publishTastingPassageFromEditor = useCallback(
    async (content: JSONContent, input: TastingPublishInput) => {
      const titles = collectNodeTitles(manuscriptRef.current.nodes);
      const raw = titles.get(manuscriptRef.current.activeNodeId) ?? "";
      const chapterTitle = isUntitledChapterTitle(raw) ? "Trecho" : raw;
      const result = await publishTastingPassage(
        document.id,
        content,
        input,
        chapterTitle,
      );
      if (result.ok && result.publishedId) {
        setTastingChapterIds((current) => {
          const next = new Set(current);
          next.add(result.publishedId!);
          return next;
        });
      }
      return result;
    },
    [document.id],
  );

  const withdrawTastingPublication = useCallback(
    async (scope: "all" | "bundle" = "all") => {
      const result = await withdrawTasting(document.id, scope);
      if (result.ok) {
        setTastingChapterIds((current) => {
          if (scope === "all") return new Set();
          const next = new Set(current);
          for (const id of result.removedIds) next.delete(id);
          return next;
        });
      }
      return result;
    },
    [document.id],
  );

  const registerContentSource = useCallback((source: () => JSONContent) => {
    contentSourceRef.current = source;
    return () => {
      if (contentSourceRef.current === source) {
        contentSourceRef.current = null;
      }
    };
  }, []);

  const registerCancelSave = useCallback((cancel: () => void | Promise<void>) => {
    cancelSaveRef.current = cancel;
    return () => {
      if (cancelSaveRef.current === cancel) {
        cancelSaveRef.current = null;
      }
    };
  }, []);

  const activeDocument = getActiveDocument(manuscript);
  const freeLayout = isFreeLayout(manuscript);
  const template = getProjectTemplate(manuscript.templateId);
  const templateName = freeLayout
    ? (getTemplateStyle(manuscript.templateId)?.name ?? template?.name)
    : template?.name;

  const value = useMemo(
    () => ({
      nodes: manuscript.nodes,
      templateName,
      freeLayout,
      activeNodeId: manuscript.activeNodeId,
      activeDocument,
      tastingChapterIds,
      tastingPick,
      tastingPickMode,
      setTastingPickMode,
      tastingSelection,
      toggleTastingSelection,
      markAllTastingChapters,
      clearTastingSelection,
      publishTastingSelection: publishPickedTasting,
      publishTastingPassage: publishTastingPassageFromEditor,
      withdrawTasting: withdrawTastingPublication,
      toggleTastingPick,
      closeTastingPick,
      documentTitle,
      setDocumentTitle,
      chapterMeasures,
      measuresReady,
      reportChapterMeasure,
      selectNode,
      addChapter,
      addSection,
      moveNode,
      deleteNode,
      renameNode,
      setSectionActLabel,
      saveActiveContent,
      applyChapterContents,
      setChapterAvailableForTasting,
      setSectionAvailableForTasting,
      registerContentSource,
      registerCancelSave,
    }),
    [
      manuscript.nodes,
      manuscript.activeNodeId,
      templateName,
      freeLayout,
      activeDocument,
      tastingChapterIds,
      tastingPick,
      tastingPickMode,
      setTastingPickMode,
      tastingSelection,
      toggleTastingSelection,
      markAllTastingChapters,
      clearTastingSelection,
      publishPickedTasting,
      publishTastingPassageFromEditor,
      withdrawTastingPublication,
      toggleTastingPick,
      closeTastingPick,
      documentTitle,
      setDocumentTitle,
      chapterMeasures,
      measuresReady,
      reportChapterMeasure,
      selectNode,
      addChapter,
      addSection,
      moveNode,
      deleteNode,
      renameNode,
      setSectionActLabel,
      saveActiveContent,
      applyChapterContents,
      setChapterAvailableForTasting,
      setSectionAvailableForTasting,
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

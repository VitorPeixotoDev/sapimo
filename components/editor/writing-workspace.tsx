"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Transaction } from "@tiptap/pm/state";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import StarterKit from "@tiptap/starter-kit";
import { useLiveQuery } from "dexie-react-hooks";
import { BubbleOpener, FLOATING_RAIL_INSET } from "@/components/editor/bubble-opener";
import { EditorContextMenu } from "@/components/editor/editor-context-menu";
import { useEditorChrome } from "@/components/editor/editor-shell";
import { EditorBubbleMenu } from "@/components/editor/editor-bubble-menu";
import { FindReplaceBar } from "@/components/editor/find-replace-bar";
import { WriteSeekButton } from "@/components/editor/write-seek-button";
import { LexiconDialog } from "@/components/editor/lexicon-dialog";
import { useManuscript } from "@/components/editor/manuscript-provider";
import { PublisherExportBar } from "@/components/editor/publisher-export-bar";
import { PublisherPreview } from "@/components/editor/publisher-preview";
import { SapientePanel } from "@/components/editor/sapiente-panel";
import { selectedDocument } from "@/lib/editor/selection-slice";
import { TastingContextDialog } from "@/components/editor/tasting-context-dialog";
import { SlashCommandMenu } from "@/components/editor/slash-command-menu";
import { StyleSettings } from "@/components/editor/style-settings";
import { useBetaPassageAnchor, type BetaPassageAnchor } from "@/components/editor/beta-passage-anchor";
import { Devolutivas } from "@/components/editor/devolutivas";
import { isWritingMode, useWorkspace } from "@/components/editor/workspace-provider";
import { WorkspaceToolbar } from "@/components/editor/workspace-toolbar";
import { WritingCanvas } from "@/components/editor/writing-canvas";
import type { SaveState, WriterChrome } from "@/components/editor/editor-status-bar";
import {
  countCharactersInString,
  countWords,
  extractCountableText,
  saveUserPreferences,
  USER_PREFERENCES_ID,
  db,
} from "@/lib/db";
import {
  EMPTY_DOCUMENT_CONTENT,
  type OwnedDocument,
} from "@/lib/documents/types";
import type { DevolutivaComment, ManuscriptDevolutivas } from "@/lib/tasting/devolutivas";
import {
  DEFAULT_EDITOR_PREFERENCES,
  normalizeEditorPreferences,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import {
  collectAnnotations,
  ensureSelectionAnnotation,
  stripInvalidAnnotationMarksFromJSON,
  transactionEditsAnnotations,
  ANNOTATION_SIDEBAR_WIDTH,
} from "@/lib/editor/annotation";
import { useChapterCloudSave } from "@/lib/documents/chapter-autosave";
import {
  chapterHasLocalEdits,
  persistChapterContent,
  recalledChapterContent,
  rememberChapterContent,
} from "@/lib/documents/chapter-cache";
import { readLocalDraft } from "@/lib/documents/draft-storage";
import {
  Literary,
  SceneBreak,
} from "@/lib/editor/literary-extension";
import { WordPagination } from "@/lib/editor/pagination-extension";
import { PageBreak } from "@/lib/editor/page-break-extension";
import { AutoCorrect } from "@/lib/editor/autocorrect-extension";
import { WriterClipboard } from "@/lib/editor/clipboard-extension";
import { WriterKeymap } from "@/lib/editor/writer-keymap";
import { FormatPainter } from "@/lib/editor/format-painter-extension";
import { FindReplace, setFindDecorations } from "@/lib/editor/find-replace-extension";
import {
  holdReadingPlace,
  readRememberedReadingPlace,
  restoreReadingPlace,
  usePersistReadingPlace,
} from "@/lib/editor/reading-place";
import { chapterForBetaQuote } from "@/lib/editor/quote-anchor";
import {
  collectFindMatches,
  nextFindIndex,
  replaceAllMatches,
  replaceFindMatch,
  selectFindMatch,
  type FindMatch,
} from "@/lib/editor/find-replace";
import { measureCountableContent } from "@/lib/editor/text";
import type { ZoomValue } from "@/lib/editor/zoom";
import { SapienteBriefing } from "@/lib/editor/sapiente-extension";
import { StructureSkeleton } from "@/lib/editor/structure-skeleton-extension";
import { TextCursor } from "@/lib/editor/text-cursor";
import { SuggestionDock } from "@/components/editor/suggestion-dock";
import { Annotation } from "@/lib/editor/annotation-extension";
import { PinnedSelection } from "@/lib/editor/pinned-selection";
import { BlockStyle, LetterSpacing } from "@/lib/editor/selection-formatting";
import {
  addSessionVocabularyWord,
  ignoreMisspelledWord,
  replaceWordRange,
  Spellcheck,
} from "@/lib/spellcheck/spellcheck-extension";
import { cn } from "@/lib/utils";
import { addDailyWords, countManuscriptWords } from "@/lib/writing-activity";
import { toPublisherHtml } from "@/lib/editor/publisher";
import {
  applySapienteCollapsed,
  findSapienteBriefing,
  sapienteBriefingCollapsed,
  upsertSapienteBriefing,
} from "@/lib/sapiente/content";
import { setSapienteCollapsed } from "@/lib/sapiente/prefs";
import { insertStructureSkeleton } from "@/lib/sapiente/skeleton";
import { findDocumentNode } from "@/lib/manuscript";
import { useSubscriberAccess } from "@/components/subscription/subscriber-access";
import { fillStructureFromBriefingPath } from "@/src/actions/ai";
import {
  getDocumentWorkspace,
  patchDocumentWorkspace,
  subscribeDocumentWorkspace,
} from "@/lib/documents/workspace-store";

function editorStats(editor: Editor) {
  const { from, to } = editor.state.selection;
  const selected = from === to ? "" : editor.state.doc.textBetween(from, to, " ");
  const raw = from === to ? "" : editor.state.doc.textBetween(from, to, "");
  const characters = countCharactersInString(raw);
  return {
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
    selectionWords: countWords(selected),
    selectionCharacters: characters.withSpaces,
    selectionCharactersWithoutSpaces: characters.withoutSpaces,
    pageCount: editor.storage.wordPagination?.pageCount ?? 1,
  };
}

function sameFindMatches(current: FindMatch[], next: FindMatch[]) {
  if (current.length !== next.length) return false;
  return current.every((match, index) => match.from === next[index]?.from && match.to === next[index]?.to);
}

function passageAround(editor: Editor, from: number, to: number) {
  const doc = editor.state.doc;
  const start = Math.max(0, from - 180);
  const end = Math.min(doc.content.size, to + 180);
  return doc.textBetween(start, end, " ").replace(/\s+/g, " ").trim().slice(0, 480);
}

export function WritingWorkspace({
  document,
  openBriefing = false,
  devolutivas,
}: {
  document: OwnedDocument;
  openBriefing?: boolean;
  devolutivas: ManuscriptDevolutivas;
}) {
  const docId = document.id;
  const { annotationsOpen, setAnnotationsOpen, chromeStore, annotationStore } =
    useEditorChrome();
  const {
    nodes,
    activeNodeId,
    activeDocument,
    documentTitle,
    selectNode,
    saveActiveContent,
    applyChapterContents,
    registerContentSource,
    registerCancelSave,
    tastingPick,
    reportChapterMeasure,
    publishTastingPassage,
  } = useManuscript();
  const { mode, setMode } = useWorkspace();
  const writing = mode === "write";
  const devolutivaMode = mode === "offensive";
  const saveActiveContentRef = useRef(saveActiveContent);
  const nodesRef = useRef(nodes);
  const activeNodeIdRef = useRef(activeNodeId);
  const lastTotalRef = useRef<number | null>(null);
  const hydratedIdRef = useRef<string | null>(null);
  const tastingPickRef = useRef(tastingPick);
  const sapienteOpenRef = useRef(false);
  const modeRef = useRef(mode);
  const [betaPassage, setBetaPassage] = useState<BetaPassageAnchor | null>(null);
  const betaPassageRef = useRef<BetaPassageAnchor | null>(null);
  betaPassageRef.current = betaPassage;
  const reportChapterMeasureRef = useRef(reportChapterMeasure);
  const tastingMeasureTimer = useRef(0);
  const chromeDraft = useRef<WriterChrome | null>(null);
  const setWriterChromeRef = useRef(chromeStore.publish);
  const currentPageRef = useRef(1);
  const pageCountRef = useRef(1);
  const publisherPageCountRef = useRef(1);
  const updateVisiblePageRef = useRef(() => {});
  const goToPageRef = useRef<(page: number) => void>(() => {});
  const syncChromeRef = useRef<(patch: Partial<WriterChrome>) => void>(() => {});
  const [forceBubble, setForceBubble] = useState(false);
  const [tastingPassage, setTastingPassage] = useState<{
    content: JSONContent | null;
    words?: number;
    blocked?: string;
  } | null>(null);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [lexicon, setLexicon] = useState<{
    word: string;
    from: number;
    to: number;
    context: string;
  } | null>(null);
  const { subscriberAuthors, openPaywall } = useSubscriberAccess();
  const revealBriefing = openBriefing && subscriberAuthors;
  const [sapienteOpen, setSapienteOpen] = useState(revealBriefing);
  const [saveState, setSaveState] = useState<SaveState>("synced");
  const { queueChapterSave, scheduleCloudSave, flushChapterSave } =
    useChapterCloudSave(setSaveState, activeNodeId);
  const [zoom, setZoom] = useState<ZoomValue>("fit");
  const [currentPage, setCurrentPage] = useState(1);
  const [findOpen, setFindOpen] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [findReplacement, setFindReplacement] = useState("");
  const [findMatchCase, setFindMatchCase] = useState(false);
  const [findWholeWord, setFindWholeWord] = useState(false);
  const [findIndex, setFindIndex] = useState(0);
  const [findMatches, setFindMatches] = useState<FindMatch[]>([]);
  const [pageCount, setPageCount] = useState(1);
  const [publisherPageCount, setPublisherPageCount] = useState(1);
  const [sapienteContent, setSapienteContent] = useState<JSONContent | null>(null);
  const [publisherDoc, setPublisherDoc] = useState<{ html: string; text: string } | null>(
    null,
  );
  tastingPickRef.current = tastingPick;
  sapienteOpenRef.current = sapienteOpen;
  modeRef.current = mode;
  reportChapterMeasureRef.current = reportChapterMeasure;
  setWriterChromeRef.current = chromeStore.publish;
  currentPageRef.current = currentPage;
  pageCountRef.current = pageCount;
  publisherPageCountRef.current = publisherPageCount;
  syncChromeRef.current = (patch) => {
    const previous = chromeDraft.current;
    if (!previous) return;
    const next = { ...previous, ...patch };
    if (modeRef.current === "publisher") next.pageCount = publisherPageCountRef.current;
    chromeDraft.current = next;
    setWriterChromeRef.current(next);
  };

  const workspace = useSyncExternalStore(
    (onStoreChange) => subscribeDocumentWorkspace(docId, onStoreChange),
    () => getDocumentWorkspace(docId, document.workspace),
    () => document.workspace,
  );
  const pageSetup = workspace.pageSetup;

  const storedPreferences = useLiveQuery(
    () => db.userPreferences.get(USER_PREFERENCES_ID),
    [],
  );

  const preferences = storedPreferences
    ? normalizeEditorPreferences(storedPreferences)
    : DEFAULT_EDITOR_PREFERENCES;

  useEffect(() => {
    saveActiveContentRef.current = saveActiveContent;
  }, [saveActiveContent]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    activeNodeIdRef.current = activeNodeId;
  }, [activeNodeId]);

  const placeBootRef = useRef(false);
  useEffect(() => {
    if (placeBootRef.current) return;
    placeBootRef.current = true;
    const place = readRememberedReadingPlace(docId);
    if (!place || place.chapterId === activeNodeIdRef.current) return;
    if (!findDocumentNode(nodesRef.current, place.chapterId)) return;
    selectNode(place.chapterId);
  }, [docId, selectNode]);

  const queueChapterSaveRef = useRef(queueChapterSave);
  const scheduleCloudSaveRef = useRef(scheduleCloudSave);
  const flushChapterSaveRef = useRef(flushChapterSave);

  useEffect(() => {
    queueChapterSaveRef.current = queueChapterSave;
    scheduleCloudSaveRef.current = scheduleCloudSave;
    flushChapterSaveRef.current = flushChapterSave;
  }, [flushChapterSave, queueChapterSave, scheduleCloudSave]);

  const editor = useEditor(
    {
      immediatelyRender: false,
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2] },
        }),
        TextStyleKit.configure({
          lineHeight: false,
        }),
        TextAlign.configure({
          types: ["heading", "paragraph"],
        }),
        LetterSpacing,
        BlockStyle,
        SceneBreak,
        PageBreak,
        AutoCorrect,
        WriterClipboard,
        WriterKeymap,
        FormatPainter,
        FindReplace,
        SapienteBriefing,
        StructureSkeleton,
        Literary,
        Spellcheck,
        Annotation,
        PinnedSelection,
        WordPagination,
        TextCursor,
      ],
      content: activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT,
      editorProps: {
        attributes: {
          class: "prose mx-auto min-h-[50vh] focus:outline-none",
          spellcheck: "false",
          lang: "pt-BR",
        },
      },
      onUpdate: ({ editor: currentEditor }) => {
        const json = currentEditor.getJSON();
        const chapterId = activeNodeIdRef.current;
        saveActiveContentRef.current(json);
        rememberChapterContent(chapterId, json, { dirty: true });
        queueChapterSaveRef.current(chapterId, json);

        const collapsed = sapienteBriefingCollapsed(json);
        if (collapsed !== null) {
          setSapienteCollapsed(docId, activeNodeIdRef.current, collapsed);
        }

        const measure = measureCountableContent(json);
        const total = countManuscriptWords(nodesRef.current, {
          id: chapterId,
          text: measure.text,
          words: measure.words,
        });
        const previous = lastTotalRef.current;
        lastTotalRef.current = total;
        if (previous != null && total > previous) {
          void addDailyWords(total - previous);
        }

        const stats = editorStats(currentEditor);
        setPageCount((current) => (current === stats.pageCount ? current : stats.pageCount));
        syncChromeRef.current({
          ...stats,
          chapterWords: measure.words,
          chapterCharacters: measure.withSpaces,
          chapterCharactersWithoutSpaces: measure.withoutSpaces,
        });

        if (tastingPickRef.current) {
          window.clearTimeout(tastingMeasureTimer.current);
          tastingMeasureTimer.current = window.setTimeout(() => {
            reportChapterMeasureRef.current(chapterId, json);
          }, 300);
        }
      },
    },
    [docId],
  );

  usePersistReadingPlace(docId, activeNodeId, editor, mode !== "offensive");

  const activeContent = activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT;
  const sapiente = sapienteOpen
    ? (sapienteContent ?? findSapienteBriefing(activeContent))
    : null;
  const publisherHtml = mode === "publisher" ? (publisherDoc?.html ?? "") : "";
  const publisherText = mode === "publisher" ? (publisherDoc?.text ?? "") : "";
  const findOptions = { caseSensitive: findMatchCase, wholeWord: findWholeWord };

  const seekText = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setFindQuery(trimmed);
      setFindIndex(0);
      setReplaceOpen(false);
      setFindOpen(true);
      if (!editor || editor.isDestroyed) return;
      const match = collectFindMatches(editor.state.doc, trimmed, {
        caseSensitive: findMatchCase,
        wholeWord: findWholeWord,
      })[0];
      if (match) selectFindMatch(editor, match);
    },
    [editor, findMatchCase, findWholeWord],
  );

  const reportPublisherPages = useCallback((count: number) => {
    publisherPageCountRef.current = count;
    setPublisherPageCount((current) => (current === count ? current : count));
  }, []);

  const goToPage = useCallback(
    (page: number) => {
      const publisher = modeRef.current === "publisher";
      const total = publisher ? publisherPageCountRef.current : pageCount;
      const next = Math.min(Math.max(1, page), Math.max(1, total));
      const scrollRoot = window.document.querySelector("[data-editor-scroll]");
      if (!(scrollRoot instanceof HTMLElement)) return;
      if (next <= 1) {
        scrollRoot.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const host = publisher
        ? window.document.querySelector("[data-publisher-preview]")
        : editor?.view.dom;
      if (!(host instanceof HTMLElement)) return;
      const target = host.querySelectorAll(".word-page-breaker")[next - 2];
      if (target instanceof HTMLElement) {
        target.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    },
    [editor, pageCount],
  );
  goToPageRef.current = goToPage;

  const stepFind = useCallback(
    (direction: 1 | -1) => {
      if (!editor || findMatches.length === 0) return;
      const from = editor.state.selection.from;
      const index = nextFindIndex(findMatches, from + (direction === 1 ? 1 : 0), direction);
      const match = findMatches[index];
      if (!match) return;
      setFindIndex(index);
      selectFindMatch(editor, match);
    },
    [editor, findMatches],
  );

  const applyFindQuery = useCallback((value: string) => {
    setFindQuery(value);
    setFindIndex(0);
  }, []);

  useEffect(() => {
    hydratedIdRef.current = null;
  }, [docId]);

  useEffect(() => {
    if (!editor) return;
    const instance = editor;
    const hydrateKey = `${docId}:${activeNodeId}`;
    if (hydratedIdRef.current === hydrateKey) return;

    let cancelled = false;

    function applyContent(content: JSONContent, dirty = false) {
      if (cancelled || instance.isDestroyed) return;
      holdReadingPlace(docId);
      instance.commands.setContent(stripInvalidAnnotationMarksFromJSON(content), {
        emitUpdate: false,
      });
      const anchoring = betaPassageRef.current?.chapterId === activeNodeId;
      const restored = anchoring
        ? false
        : restoreReadingPlace(instance, docId, activeNodeId);
      if (
        !anchoring &&
        !restored &&
        instance.state.selection.empty &&
        (instance.state.selection.from === 0 ||
          !instance.state.selection.$from.parent.isTextblock)
      ) {
        instance.commands.setTextSelection(1);
      }
      const json = instance.getJSON();
      rememberChapterContent(
        activeNodeId,
        json,
        dirty ? { dirty: true } : undefined,
      );
      hydratedIdRef.current = hydrateKey;
      const measure = measureCountableContent(json);
      lastTotalRef.current = countManuscriptWords(nodesRef.current, {
        id: activeNodeId,
        text: measure.text,
        words: measure.words,
      });
      const stats = editorStats(instance);
      setPageCount((current) => (current === stats.pageCount ? current : stats.pageCount));
      syncChromeRef.current({
        ...stats,
        chapterWords: measure.words,
        chapterCharacters: measure.withSpaces,
        chapterCharactersWithoutSpaces: measure.withoutSpaces,
      });
      annotationStore.publish(collectAnnotations(instance.state.doc));
      if (sapienteOpenRef.current) setSapienteContent(findSapienteBriefing(json));
      if (modeRef.current === "publisher") {
        setPublisherDoc({
          html: toPublisherHtml(instance.getHTML()),
          text: measure.text,
        });
      }
    }

    function withStoredCollapsed(content: JSONContent) {
      if (revealBriefing) {
        setSapienteCollapsed(docId, activeNodeId, false);
        return applySapienteCollapsed(content, false);
      }
      const stored =
        getDocumentWorkspace(docId).sapienteCollapsed[activeNodeId] === true;
      const inDoc = sapienteBriefingCollapsed(content);
      if (inDoc === true) {
        setSapienteCollapsed(docId, activeNodeId, true);
      }
      if (stored && inDoc === false) {
        return applySapienteCollapsed(content, true);
      }
      return content;
    }

    const draft = readLocalDraft(activeNodeId);
    const cached = recalledChapterContent(activeNodeId);
    const dirty = Boolean(draft) || chapterHasLocalEdits(activeNodeId);
    const source = draft?.content ?? cached ?? activeContent;
    const serverBriefing = revealBriefing
      ? findSapienteBriefing(activeContent)
      : null;
    const revealed = serverBriefing
      ? upsertSapienteBriefing(source, serverBriefing)
      : source;
    applyContent(withStoredCollapsed(revealed), dirty);
    if (draft) {
      setSaveState("local");
      scheduleCloudSaveRef.current(activeNodeId, draft.content);
    } else if (dirty) {
      setSaveState("local");
    } else {
      setSaveState("synced");
    }

    return () => {
      cancelled = true;
    };
  }, [activeContent, activeNodeId, annotationStore, docId, editor, revealBriefing]);

  useBetaPassageAnchor({
    editor,
    documentId: docId,
    activeNodeId,
    passage: betaPassage,
    ready: writing,
    onDone: () => setBetaPassage(null),
  });

  useEffect(() => {
    if (!editor) return;
    return registerContentSource(() => editor.getJSON());
  }, [editor, registerContentSource]);

  useEffect(() => {
    return registerCancelSave(() => {
      flushChapterSaveRef.current();
    });
  }, [registerCancelSave]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (mode === "write") {
      editor.commands.enableWordPages();
    } else {
      editor.commands.disableWordPages();
    }
  }, [editor, mode]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (!writing) {
      editor.view.dispatch(editor.state.tr.setMeta("editorBubbleMenu", "hide"));
      return;
    }

    const timer = window.setTimeout(() => {
      editor.commands.restorePinnedSelection();
      const { from, to } = editor.state.selection;
      if (from !== to) {
        editor.view.dispatch(editor.state.tr.setMeta("editorBubbleMenu", "show"));
      }
    }, 50);
    return () => window.clearTimeout(timer);
  }, [writing, editor]);

  useEffect(() => {
    if (!forceBubble || !editor || editor.isDestroyed) return;
    editor.view.dispatch(editor.state.tr.setMeta("editorBubbleMenu", "show"));
  }, [forceBubble, editor]);

  useEffect(() => {
    if (!editor) {
      annotationStore.setActions(null);
      annotationStore.publish([]);
      return;
    }

    annotationStore.setActions({
      updateNote: (id, note) => {
        editor.commands.updateAnnotation(id, { note });
      },
      updateColor: (id, color) => {
        editor.commands.updateAnnotation(id, { color });
      },
      remove: (id) => {
        editor.commands.removeAnnotation(id);
      },
      focus: (id) => {
        if (!isWritingMode(mode)) setMode("write");
        editor.commands.focusAnnotation(id);
        editor.commands.focus();
      },
    });
    annotationStore.publish(collectAnnotations(editor.state.doc));

    const onTransaction = ({ transaction }: { transaction: Transaction }) => {
      if (!transactionEditsAnnotations(transaction)) return;
      annotationStore.publish(collectAnnotations(editor.state.doc));
    };
    editor.on("transaction", onTransaction);
    return () => {
      editor.off("transaction", onTransaction);
      annotationStore.setActions(null);
    };
  }, [annotationStore, editor, mode, setMode]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.commands.setPageChrome({
      header: pageSetup.header,
      footerMode: pageSetup.footerMode,
    });
  }, [editor, pageSetup.header, pageSetup.footerMode]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const publish = () => {
      const matches =
        findOpen && findQuery.trim()
          ? collectFindMatches(editor.state.doc, findQuery, findOptions)
          : [];
      setFindMatches((current) => (sameFindMatches(current, matches) ? current : matches));
    };
    publish();
    if (!findOpen) return;
    editor.on("update", publish);
    return () => {
      editor.off("update", publish);
    };
  }, [editor, findMatchCase, findOpen, findQuery, findWholeWord]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const current = findMatches.length === 0 ? 0 : Math.min(findIndex, findMatches.length - 1);
    setFindDecorations(editor, findOpen ? findMatches : [], current);
  }, [editor, findOpen, findMatches, findIndex]);

  useEffect(() => {
    if (!sapienteOpen || !editor || editor.isDestroyed) return;
    const publish = () => {
      const next = findSapienteBriefing(editor.getJSON());
      setSapienteContent((current) =>
        JSON.stringify(current) === JSON.stringify(next) ? current : next,
      );
    };
    publish();
    editor.on("update", publish);
    return () => {
      editor.off("update", publish);
    };
  }, [editor, sapienteOpen]);

  useEffect(() => {
    if (mode !== "publisher" || !editor || editor.isDestroyed) {
      setPublisherDoc(null);
      return;
    }
    let timer = 0;
    const publish = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (editor.isDestroyed) return;
        const json = editor.getJSON();
        setPublisherDoc({
          html: toPublisherHtml(editor.getHTML()),
          text: extractCountableText(json),
        });
      }, 200);
    };
    publish();
    editor.on("update", publish);
    return () => {
      window.clearTimeout(timer);
      editor.off("update", publish);
    };
  }, [editor, mode]);

  useEffect(() => {
    if (!writing) return;

    function onKeyDown(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "f") {
        event.preventDefault();
        setFindOpen(true);
        setReplaceOpen(false);
        return;
      }
      if (mod && event.key.toLowerCase() === "h") {
        event.preventDefault();
        setFindOpen(true);
        setReplaceOpen(true);
        return;
      }
      if (mod && event.key.toLowerCase() === "g") {
        event.preventDefault();
        const raw = window.prompt("Ir para a página", String(currentPage));
        const page = Number.parseInt(raw ?? "", 10);
        if (Number.isInteger(page)) goToPage(page);
        return;
      }
      if (event.key === "F3") {
        event.preventDefault();
        if (!findOpen) setFindOpen(true);
        else stepFind(event.shiftKey ? -1 : 1);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [writing, findOpen, currentPage, goToPage, stepFind]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) {
      chromeDraft.current = null;
      chromeStore.publish(null);
      return;
    }

    const measure = measureCountableContent(editor.getJSON());
    const stats = editorStats(editor);
    const initial: WriterChrome = {
      ...stats,
      undo: () => editor.chain().focus().undo().run(),
      redo: () => editor.chain().focus().redo().run(),
      saveState,
      flushSave: () => flushChapterSaveRef.current(),
      currentPage: currentPageRef.current,
      chapterWords: measure.words,
      chapterCharacters: measure.withSpaces,
      chapterCharactersWithoutSpaces: measure.withoutSpaces,
      zoom,
      setZoom,
      paged: mode === "write" || mode === "publisher",
      onFind: () => {
        setMode("write");
        setFindOpen(true);
      },
      onGoToPage: (page) => goToPageRef.current(page),
    };
    chromeDraft.current = initial;
    chromeStore.publish(initial);
    setPageCount((current) => (current === stats.pageCount ? current : stats.pageCount));

    let frame = 0;
    const publishStats = () => {
      frame = 0;
      if (editor.isDestroyed) return;
      const next = editorStats(editor);
      setPageCount((current) => (current === next.pageCount ? current : next.pageCount));
      syncChromeRef.current(next);
    };
    // Page recount dispatches while React may already be committing. Updating
    // here would nest setPageCount inside that commit until React aborts it.
    const onTransaction = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(publishStats);
    };
    editor.on("transaction", onTransaction);
    return () => {
      window.cancelAnimationFrame(frame);
      editor.off("transaction", onTransaction);
      chromeDraft.current = null;
      chromeStore.publish(null);
    };
    // saveState, zoom and mode are patched by the effect below so this one
    // does not tear the chrome down on every status change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chromeStore, editor]);

  useEffect(() => {
    syncChromeRef.current({
      saveState,
      zoom,
      setZoom,
      currentPage,
      pageCount: mode === "publisher" ? publisherPageCount : pageCount,
      paged: mode === "write" || mode === "publisher",
      onFind: () => {
        setMode("write");
        setFindOpen(true);
      },
    });
  }, [currentPage, mode, pageCount, publisherPageCount, saveState, setMode, setZoom, zoom]);

  useEffect(() => {
    return () => window.clearTimeout(tastingMeasureTimer.current);
  }, []);

  useEffect(() => {
    const root = window.document.querySelector("[data-editor-scroll]");
    if (!(root instanceof HTMLElement) || (mode !== "write" && mode !== "publisher")) {
      return;
    }

    let frame = 0;
    function update() {
      if (!(root instanceof HTMLElement)) return;
      const host =
        mode === "publisher"
          ? window.document.querySelector("[data-publisher-preview]")
          : editor?.view.dom;
      if (!(host instanceof HTMLElement)) return;
      const breakers = host.querySelectorAll(".word-page-breaker");
      const top = root.getBoundingClientRect().top + 96;
      let page = 1;
      breakers.forEach((node, index) => {
        if (node.getBoundingClientRect().top < top) page = index + 2;
      });
      const total =
        mode === "publisher" ? publisherPageCountRef.current : pageCountRef.current;
      const next = Math.min(Math.max(1, page), Math.max(1, total));
      setCurrentPage((current) => (current === next ? current : next));
    }
    function onScroll() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    }

    updateVisiblePageRef.current = update;
    update();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      updateVisiblePageRef.current = () => {};
      window.cancelAnimationFrame(frame);
      root.removeEventListener("scroll", onScroll);
    };
  }, [editor, mode]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => updateVisiblePageRef.current());
    return () => window.cancelAnimationFrame(frame);
  }, [pageCount, publisherPageCount]);

  function updatePreferences(patch: Partial<EditorPreferences>) {
    void saveUserPreferences(patch);
  }

  function requestTastingPassage() {
    if (!editor || editor.isDestroyed) return;
    const content = selectedDocument(editor);
    if (!content) {
      setTastingPassage({
        content: null,
        blocked: "Selecione um trecho com texto.",
      });
      return;
    }
    const words = countWords(extractCountableText(content));
    if (words <= 0) {
      setTastingPassage({
        content: null,
        blocked: "Selecione um trecho com texto.",
      });
      return;
    }
    setTastingPassage({ content, words });
  }

  function openBetaPassage(comment: DevolutivaComment) {
    if (!comment.quote) return;
    const chapterId = chapterForBetaQuote(nodesRef.current, comment.chapterId, comment.quote);
    setMode("write");
    if (!chapterId) return;
    const next = { chapterId, quote: comment.quote };
    betaPassageRef.current = next;
    setBetaPassage(next);
    if (chapterId !== activeNodeIdRef.current) selectNode(chapterId);
  }

  return (
    <div
      data-writing-theme={mode === "write" ? preferences.theme : undefined}
      className={cn(
        "min-h-full transition-colors duration-500",
        (mode === "write" || mode === "publisher") && "word-desk-surface",
      )}
    >
      <WorkspaceToolbar />
      {devolutivaMode ? (
        <Devolutivas data={devolutivas} onOpenInEditor={openBetaPassage} />
      ) : null}

      {mode === "publisher" ? (
        <div
          className="sticky top-4 z-30 mr-4 mb-1 ml-auto w-fit"
          data-preserve-editor-focus
        >
          <PublisherExportBar
            title={documentTitle}
            nodes={nodes}
            activeNodeId={activeNodeId}
            pageSetup={pageSetup}
            getActiveContent={() => (editor && !editor.isDestroyed ? editor.getJSON() : null)}
          />
        </div>
      ) : null}

      {writing && editor ? (
        <FindReplaceBar
          open={findOpen}
          replaceOpen={replaceOpen}
          query={findQuery}
          replacement={findReplacement}
          matchCase={findMatchCase}
          wholeWord={findWholeWord}
          current={findMatches.length === 0 ? 0 : findIndex}
          total={findMatches.length}
          onQueryChange={applyFindQuery}
          onReplacementChange={setFindReplacement}
          onMatchCaseChange={setFindMatchCase}
          onWholeWordChange={setFindWholeWord}
          onNext={() => stepFind(1)}
          onPrev={() => stepFind(-1)}
          onReplace={() => {
            const match = findMatches[findIndex];
            if (!editor || !match) return;
            replaceFindMatch(editor, match, findReplacement);
          }}
          onReplaceAll={() => {
            if (!editor) return;
            replaceAllMatches(editor, findQuery, findReplacement, findOptions);
          }}
          onClose={() => {
            setFindOpen(false);
            if (editor) setFindDecorations(editor, [], 0);
          }}
          onToggleReplace={() => setReplaceOpen((open) => !open)}
        />
      ) : null}

      {writing && editor ? (
        <BubbleOpener
          editor={editor}
          offsetRight={annotationsOpen ? ANNOTATION_SIDEBAR_WIDTH : 0}
          bubbleVisible={bubbleVisible}
          annotationStore={annotationStore}
          annotationsOpen={annotationsOpen}
          sapienteOpen={sapienteOpen}
          sapienteLocked={!subscriberAuthors}
          onForceShow={() => setForceBubble(true)}
          onToggleAnnotations={() => setAnnotationsOpen((open) => !open)}
          onToggleSapiente={() => {
            if (!subscriberAuthors) {
              openPaywall();
              return;
            }
            setSapienteOpen((open) => !open);
          }}
        >
          <SuggestionDock editor={editor} placement="rail" />
        </BubbleOpener>
      ) : null}

  {writing && subscriberAuthors && sapienteOpen ? (
        <SapientePanel
          content={sapiente}
          offsetRight={annotationsOpen ? ANNOTATION_SIDEBAR_WIDTH : 0}
          onClose={() => setSapienteOpen(false)}
          onChoosePath={async (path) => {
            if (!editor || editor.isDestroyed) {
              return { ok: false, error: "Abra o capítulo para aplicar o caminho." };
            }
            const result = await fillStructureFromBriefingPath({
              documentId: docId,
              chapterId: activeNodeIdRef.current,
              path,
            });
            if (!result.success) return { ok: false, error: result.error };

            const updates: Record<string, JSONContent> = {};
            for (const [chapterId, suggestion] of Object.entries(result.suggestions)) {
              const base =
                chapterId === activeNodeIdRef.current
                  ? editor.getJSON()
                  : (recalledChapterContent(chapterId) ??
                    findDocumentNode(nodesRef.current, chapterId)?.content ??
                    null);
              if (!base) continue;
              updates[chapterId] = insertStructureSkeleton(base, suggestion);
            }
            const activeId = activeNodeIdRef.current;
            const activeNext = updates[activeId];
            if (activeNext) {
              editor.commands.setContent(activeNext, { emitUpdate: false });
              queueChapterSaveRef.current(activeId, activeNext);
            }
            applyChapterContents(updates);
            await Promise.all(
              Object.entries(updates)
                .filter(([chapterId]) => chapterId !== activeId)
                .map(([chapterId, content]) =>
                  persistChapterContent(chapterId, content),
                ),
            );
            setSaveState("synced");
            return { ok: true };
          }}
        />
      ) : null}

      {editor ? (
        <EditorBubbleMenu
          editor={editor}
          enabled={writing}
          dockInset={
            (annotationsOpen ? ANNOTATION_SIDEBAR_WIDTH : 0) +
            FLOATING_RAIL_INSET +
            (subscriberAuthors && sapienteOpen ? 460 : 0)
          }
          forceShow={writing && forceBubble}
          onForceHide={() => setForceBubble(false)}
          onVisibleChange={setBubbleVisible}
          onOpenStyle={() => setMode("settings")}
          onConsult={(word, from, to) =>
            setLexicon({ word, from, to, context: passageAround(editor, from, to) })
          }
          onPublishTasting={requestTastingPassage}
        />
      ) : null}

      {writing && editor ? <SlashCommandMenu editor={editor} /> : null}
      {writing && editor ? (
        <EditorContextMenu
          editor={editor}
          enabled={writing}
          onConsult={(word, from, to) =>
            setLexicon({ word, from, to, context: passageAround(editor, from, to) })
          }
          onAnnotate={() => {
            const { from, to } = editor.state.selection;
            if (from === to) return;
            ensureSelectionAnnotation(editor);
            setForceBubble(true);
          }}
          onPublishTasting={requestTastingPassage}
        />
      ) : null}

      {tastingPassage ? (
        <TastingContextDialog
          blockedMessage={tastingPassage.blocked}
          wordCount={tastingPassage.words}
          onClose={() => setTastingPassage(null)}
          onConfirm={async (input) => {
            if (!tastingPassage.content) return { ok: false };
            const result = await publishTastingPassage(tastingPassage.content, input);
            if (result.ok) setTastingPassage(null);
            return result;
          }}
        />
      ) : null}

      <div
        aria-hidden={!writing}
        inert={!writing ? true : undefined}
        className={cn(
          !writing && "pointer-events-none invisible h-0 overflow-hidden",
        )}
      >
        <WritingCanvas
          preferences={preferences}
          pageSetup={pageSetup}
          zoom={zoom}
        >
          <EditorContent editor={editor} />
        </WritingCanvas>
      </div>

      {mode === "publisher" ? (
        <div data-preserve-editor-focus>
          <PublisherPreview
            html={publisherHtml}
            text={publisherText}
            pageSetup={pageSetup}
            zoom={zoom}
            onPageCount={reportPublisherPages}
          />
        </div>
      ) : null}

      {mode === "write" ? (
        <WriteSeekButton
          currentPage={currentPage}
          pageCount={pageCount}
          onFindText={seekText}
          onGoToPage={goToPage}
        />
      ) : null}

      {mode === "settings" ? (
        <div data-preserve-editor-focus>
          <StyleSettings
            preferences={preferences}
            pageSetup={pageSetup}
            onChange={updatePreferences}
            onPageSetupChange={(patch) => {
              patchDocumentWorkspace(docId, {
                pageSetup: { ...pageSetup, ...patch },
              });
            }}
          />
        </div>
      ) : null}

      <LexiconDialog
        word={lexicon?.word ?? ""}
        context={lexicon?.context ?? ""}
        open={lexicon !== null}
        onOpenChange={(open) => {
          if (!open) {
            setLexicon(null);
            requestAnimationFrame(() => editor?.commands.restorePinnedSelection());
          }
        }}
        onReplace={(next) => {
          if (!editor || !lexicon) return;
          replaceWordRange(editor, lexicon.from, lexicon.to, next);
          setLexicon(null);
        }}
        onIgnore={(word) => {
          if (!editor) return;
          ignoreMisspelledWord(editor, word);
          setLexicon(null);
        }}
        onAddVocabulary={(word) => {
          if (!editor) return;
          addSessionVocabularyWord(editor, word);
        }}
      />
    </div>
  );
}

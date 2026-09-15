"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import { useDebouncedCallback } from "use-debounce";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import StarterKit from "@tiptap/starter-kit";
import { useLiveQuery } from "dexie-react-hooks";
import { BookPreview } from "@/components/editor/book-preview";
import { BubbleOpener, FLOATING_RAIL_INSET } from "@/components/editor/bubble-opener";
import { useEditorChrome } from "@/components/editor/editor-shell";
import { EditorBubbleMenu } from "@/components/editor/editor-bubble-menu";
import { LexiconDialog } from "@/components/editor/lexicon-dialog";
import { useManuscript } from "@/components/editor/manuscript-provider";
import { PublisherPreview } from "@/components/editor/publisher-preview";
import { SapientePanel } from "@/components/editor/sapiente-panel";
import { SlashCommandMenu } from "@/components/editor/slash-command-menu";
import { StyleSettings } from "@/components/editor/style-settings";
import { isWritingMode, useWorkspace } from "@/components/editor/workspace-provider";
import { WorkspaceToolbar } from "@/components/editor/workspace-toolbar";
import { WritingCanvas } from "@/components/editor/writing-canvas";
import {
  countWords,
  extractCountableText,
  extractPlainText,
  saveUserPreferences,
  USER_PREFERENCES_ID,
  db,
} from "@/lib/db";
import {
  EMPTY_DOCUMENT_CONTENT,
  type OwnedDocument,
} from "@/lib/documents/types";
import {
  DEFAULT_EDITOR_PREFERENCES,
  getWritingTheme,
  normalizeEditorPreferences,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import {
  collectAnnotations,
  stripInvalidAnnotationMarksFromJSON,
  transactionTouchesAnnotations,
  ANNOTATION_SIDEBAR_WIDTH,
  type AnnotationRecord,
} from "@/lib/editor/annotation";
import {
  persistChapterContent,
  recalledChapterContent,
  rememberChapterContent,
  chapterHasLocalEdits,
} from "@/lib/documents/chapter-cache";
import {
  Literary,
  SceneBreak,
} from "@/lib/editor/literary-extension";
import { WordPagination } from "@/lib/editor/pagination-extension";
import { SapienteBriefing } from "@/lib/editor/sapiente-extension";
import { Annotation } from "@/lib/editor/annotation-extension";
import { PinnedSelection } from "@/lib/editor/pinned-selection";
import { BlockStyle, LetterSpacing } from "@/lib/editor/selection-formatting";
import {
  ignoreMisspelledWord,
  replaceWordRange,
  Spellcheck,
} from "@/lib/spellcheck/spellcheck-extension";
import { cn } from "@/lib/utils";
import { addDailyWords, countManuscriptWords } from "@/lib/writing-activity";
import { getChapterContent } from "@/src/actions/documents";
import { toPublisherHtml } from "@/lib/editor/publisher";
import {
  applySapienteCollapsed,
  findSapienteBriefing,
  sapienteBriefingCollapsed,
} from "@/lib/sapiente/content";
import { setSapienteCollapsed } from "@/lib/sapiente/prefs";
import { getDocumentWorkspace } from "@/lib/documents/workspace-store";

const CHAPTER_AUTOSAVE_MS = 1500;
const EMPTY_ANNOTATIONS: AnnotationRecord[] = [];

export function WritingWorkspace({ document }: { document: OwnedDocument }) {
  const docId = document.id;
  const { setWordCount, annotationsOpen, setAnnotationsOpen, setAnnotationsApi } =
    useEditorChrome();
  const {
    nodes,
    activeNodeId,
    activeDocument,
    saveActiveContent,
    registerContentSource,
    registerCancelSave,
  } = useManuscript();
  const { mode, setMode } = useWorkspace();
  const writing = isWritingMode(mode);
  const saveActiveContentRef = useRef(saveActiveContent);
  const nodesRef = useRef(nodes);
  const activeNodeIdRef = useRef(activeNodeId);
  const lastTotalRef = useRef<number | null>(null);
  const hydratedIdRef = useRef<string | null>(null);
  const [forceBubble, setForceBubble] = useState(false);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [lexicon, setLexicon] = useState<{
    word: string;
    from: number;
    to: number;
  } | null>(null);
  const [sapienteOpen, setSapienteOpen] = useState(false);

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

  const persistChapter = useDebouncedCallback(
    (chapterId: string, content: JSONContent) => {
      persistChapterContent(chapterId, content);
    },
    CHAPTER_AUTOSAVE_MS,
  );
  const persistChapterRef = useRef(persistChapter);

  useEffect(() => {
    persistChapterRef.current = persistChapter;
  }, [persistChapter]);
  const fetchedChaptersRef = useRef(new Set<string>());
  const dirtyRef = useRef(false);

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
        SapienteBriefing,
        Literary,
        Spellcheck,
        Annotation,
        PinnedSelection,
        WordPagination,
      ],
      content: activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT,
      editorProps: {
        attributes: {
          class: "prose mx-auto min-h-[50vh] focus:outline-none",
          spellcheck: "false",
          lang: "pt-BR",
        },
      },
      onUpdate: ({ editor: currentEditor, transaction }) => {
        dirtyRef.current = true;
        const json = currentEditor.getJSON();
        const chapterId = activeNodeIdRef.current;
        saveActiveContentRef.current(json);
        rememberChapterContent(chapterId, json, { dirty: true });

        if (transactionTouchesAnnotations(transaction)) {
          persistChapterRef.current.cancel();
          persistChapterContent(chapterId, json);
        } else {
          persistChapterRef.current(chapterId, json);
        }

        const collapsed = sapienteBriefingCollapsed(json);
        if (collapsed !== null) {
          setSapienteCollapsed(docId, activeNodeIdRef.current, collapsed);
        }

        const total = countManuscriptWords(nodesRef.current, {
          id: activeNodeIdRef.current,
          text: extractCountableText(json),
        });
        const previous = lastTotalRef.current;
        lastTotalRef.current = total;
        if (previous != null && total > previous) {
          void addDailyWords(total - previous);
        }
      },
    },
    [docId],
  );

  const snapshot = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) {
        return {
          text: "",
          html: "",
          countable: "",
          annotations: [],
          sapiente: null,
        };
      }
      const json = instance.getJSON();
      return {
        text: instance.getText({ blockSeparator: "\n\n" }),
        html: instance.getHTML(),
        countable: extractCountableText(json),
        annotations: collectAnnotations(instance.state.doc),
        sapiente: findSapienteBriefing(json),
      };
    },
  });

  const activeContent = activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT;
  const plainText = snapshot?.text ?? extractPlainText(activeContent);
  const countableText =
    snapshot?.countable ?? extractCountableText(activeContent);
  const html = snapshot?.html ?? "";
  const annotations = snapshot?.annotations ?? EMPTY_ANNOTATIONS;
  const sapiente = snapshot?.sapiente ?? findSapienteBriefing(activeContent);
  const publisherHtml = toPublisherHtml(html);

  useEffect(() => {
    setWordCount(countWords(countableText));
  }, [countableText, setWordCount]);

  useEffect(() => {
    hydratedIdRef.current = null;
    fetchedChaptersRef.current = new Set();
  }, [docId]);

  useEffect(() => {
    if (!editor) return;
    return () => {
      persistChapterRef.current.flush();
      if (hydratedIdRef.current && !editor.isDestroyed) {
        const json = editor.getJSON();
        saveActiveContentRef.current(json);
        persistChapterContent(activeNodeIdRef.current, json);
      }
    };
  }, [docId, editor]);

  useEffect(() => {
    if (!editor) return;
    const instance = editor;

    function onLeave() {
      if (!hydratedIdRef.current || instance.isDestroyed) return;
      persistChapterRef.current.flush();
      const json = instance.getJSON();
      saveActiveContentRef.current(json);
      persistChapterContent(activeNodeIdRef.current, json);
    }

    function onVisibility() {
      if (window.document.visibilityState === "hidden") onLeave();
    }

    window.addEventListener("pagehide", onLeave);
    window.document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      window.document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const instance = editor;
    const hydrateKey = `${docId}:${activeNodeId}`;
    if (hydratedIdRef.current === hydrateKey) return;

    let cancelled = false;
    dirtyRef.current = false;

    function applyContent(content: JSONContent) {
      if (cancelled || instance.isDestroyed) return;
      instance.commands.setContent(stripInvalidAnnotationMarksFromJSON(content), {
        emitUpdate: false,
      });
      rememberChapterContent(activeNodeId, instance.getJSON());
      hydratedIdRef.current = hydrateKey;
      lastTotalRef.current = countManuscriptWords(nodesRef.current, {
        id: activeNodeId,
        text: extractCountableText(instance.getJSON()),
      });
    }

    function withStoredCollapsed(content: JSONContent) {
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

    const cached = recalledChapterContent(activeNodeId);
    applyContent(withStoredCollapsed(cached ?? activeContent));
    if (chapterHasLocalEdits(activeNodeId)) dirtyRef.current = true;

    const shouldFetch = !fetchedChaptersRef.current.has(hydrateKey);
    if (!shouldFetch) return () => {
      cancelled = true;
    };

    fetchedChaptersRef.current.add(hydrateKey);
    void getChapterContent(activeNodeId).then((result) => {
      if (cancelled || instance.isDestroyed || dirtyRef.current) return;
      if (hydratedIdRef.current !== hydrateKey) return;
      if (!result.content) return;

      const next = withStoredCollapsed(result.content);
      applyContent(next);
    });

    return () => {
      cancelled = true;
    };
  }, [activeContent, activeNodeId, docId, editor]);

  useEffect(() => {
    if (!editor) return;
    return registerContentSource(() => editor.getJSON());
  }, [editor, registerContentSource]);

  useEffect(() => {
    return registerCancelSave(() => {
      persistChapterRef.current.flush();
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
    if (!writing) setSapienteOpen(false);
  }, [writing]);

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
      setAnnotationsApi(null);
      return;
    }

    setAnnotationsApi({
      items: annotations,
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
  }, [annotations, editor, mode, setAnnotationsApi, setMode]);

  useEffect(() => {
    return () => setAnnotationsApi(null);
  }, [setAnnotationsApi]);

  function updatePreferences(patch: Partial<EditorPreferences>) {
    void saveUserPreferences(patch);
  }

  return (
    <div
      data-writing-theme={mode === "write" ? preferences.theme : undefined}
      className={cn(
        "min-h-full transition-colors duration-500",
        (mode === "write" || mode === "publisher") && "word-desk-surface",
        mode === "offensive" && getWritingTheme(preferences.theme).className,
      )}
    >
      {mode !== "book" ? <WorkspaceToolbar /> : null}

      {writing && editor ? (
        <BubbleOpener
          editor={editor}
          offsetRight={annotationsOpen ? ANNOTATION_SIDEBAR_WIDTH : 0}
          bubbleVisible={bubbleVisible}
          annotationCount={annotations.length}
          annotationsOpen={annotationsOpen}
          sapienteOpen={sapienteOpen}
          onForceShow={() => setForceBubble(true)}
          onToggleAnnotations={() => setAnnotationsOpen((open) => !open)}
          onToggleSapiente={() => setSapienteOpen((open) => !open)}
        />
      ) : null}

      {writing && sapienteOpen ? (
        <SapientePanel
          content={sapiente}
          offsetRight={annotationsOpen ? ANNOTATION_SIDEBAR_WIDTH : 0}
          onClose={() => setSapienteOpen(false)}
        />
      ) : null}

      {editor ? (
        <EditorBubbleMenu
          editor={editor}
          enabled={writing}
          dockInset={
            (annotationsOpen ? ANNOTATION_SIDEBAR_WIDTH : 0) +
            FLOATING_RAIL_INSET +
            (sapienteOpen ? 332 : 0)
          }
          forceShow={writing && forceBubble}
          onForceHide={() => setForceBubble(false)}
          onVisibleChange={setBubbleVisible}
          onOpenStyle={() => setMode("settings")}
          onConsult={(word, from, to) => setLexicon({ word, from, to })}
        />
      ) : null}

      {writing && editor ? <SlashCommandMenu editor={editor} /> : null}

      <div
        aria-hidden={!writing}
        className={cn(
          !writing && "pointer-events-none invisible h-0 overflow-hidden",
        )}
      >
        <WritingCanvas preferences={preferences} offensive={mode === "offensive"}>
          <EditorContent editor={editor} />
        </WritingCanvas>
      </div>

      {mode === "publisher" ? (
        <div data-preserve-editor-focus>
          <PublisherPreview html={publisherHtml} text={countableText} />
        </div>
      ) : null}

      {mode === "book" ? (
        <div data-preserve-editor-focus>
          <BookPreview html={html} text={plainText} />
        </div>
      ) : null}

      {mode === "settings" ? (
        <div data-preserve-editor-focus>
          <StyleSettings preferences={preferences} onChange={updatePreferences} />
        </div>
      ) : null}

      <LexiconDialog
        word={lexicon?.word ?? ""}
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
      />
    </div>
  );
}

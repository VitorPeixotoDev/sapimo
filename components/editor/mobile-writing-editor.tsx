"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { EditorContent, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import { TextStyleKit } from "@tiptap/extension-text-style";
import StarterKit from "@tiptap/starter-kit";
import {
  MobileIgnoredAnnotation,
  MobileIgnoredPageBreak,
  MobileIgnoredSceneBreak,
  prepareMobileContent,
} from "@/lib/editor/mobile-plain-extensions";
import { SapienteBriefing } from "@/lib/editor/sapiente-extension";
import { StructureSkeleton } from "@/lib/editor/structure-skeleton-extension";
import { TextCursor } from "@/lib/editor/text-cursor";
import { SuggestionDock } from "@/components/editor/suggestion-dock";
import { TastingContextDialog } from "@/components/editor/tasting-context-dialog";
import { ArrowLeft, Bold, Italic, Monitor, Type } from "lucide-react";
import { useBetaPassageAnchor, type BetaPassageAnchor } from "@/components/editor/beta-passage-anchor";
import { DrawerStatusMenu } from "@/components/editor/drawer-status-menu";
import { SaveStateLabel, type SaveState } from "@/components/editor/editor-status-bar";
import { useManuscript } from "@/components/editor/manuscript-provider";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import {
  countWords,
  extractCountableText,
} from "@/lib/db";
import { useChapterCloudSave } from "@/lib/documents/chapter-autosave";
import {
  recalledChapterContent,
  rememberChapterContent,
  chapterHasLocalEdits,
} from "@/lib/documents/chapter-cache";
import { readLocalDraft } from "@/lib/documents/draft-storage";
import type { DocumentStatus } from "@/lib/documents/status";
import { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/types";
import { stripInvalidAnnotationMarksFromJSON } from "@/lib/editor/annotation";
import {
  holdReadingPlace,
  readRememberedReadingPlace,
  restoreReadingPlace,
  usePersistReadingPlace,
} from "@/lib/editor/reading-place";
import { seedDocumentWorkspace } from "@/lib/documents/workspace-store";
import type { DocumentWorkspace } from "@/lib/documents/workspace";
import { findDocumentNode } from "@/lib/manuscript";
import { MAX_TASTING_WORDS } from "@/lib/tasting/constants";
import { truncateJsonContent } from "@/lib/tasting/content";
import { addDailyWords, countManuscriptWords } from "@/lib/writing-activity";
import type { ManuscriptNode } from "@/lib/manuscript/types";
import { updateOwnedDocument } from "@/src/actions/documents";
import { cn } from "@/lib/utils";

export function MobileWritingEditor({
  documentId,
  initialTitle,
  initialStatus,
  initialWorkspace,
  passageAnchor = null,
  onPassageAnchored,
}: {
  documentId: string;
  initialTitle: string;
  initialStatus: DocumentStatus;
  initialWorkspace?: DocumentWorkspace;
  passageAnchor?: BetaPassageAnchor | null;
  onPassageAnchored?: () => void;
}) {
  seedDocumentWorkspace(documentId, initialWorkspace);
  const {
    nodes,
    activeNodeId,
    activeDocument,
    selectNode,
    saveActiveContent,
    registerContentSource,
    registerCancelSave,
    publishTastingPassage,
  } = useManuscript();
  const chapters = useMemo(() => listChapters(nodes), [nodes]);
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<SaveState>("synced");
  const [tastingPassage, setTastingPassage] = useState<{
    content: JSONContent | null;
    words?: number;
    blocked?: string;
  } | null>(null);
  const { queueChapterSave, scheduleCloudSave, flushChapterSave } =
    useChapterCloudSave(setSaveState, activeNodeId);
  const activeNodeIdRef = useRef(activeNodeId);
  const nodesRef = useRef(nodes);
  const saveActiveContentRef = useRef(saveActiveContent);
  const hydratedKeyRef = useRef<string | null>(null);
  const passageRef = useRef<BetaPassageAnchor | null>(passageAnchor);
  passageRef.current = passageAnchor;
  const lastTotalRef = useRef<number | null>(null);
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueChapterSaveRef = useRef(queueChapterSave);
  const scheduleCloudSaveRef = useRef(scheduleCloudSave);
  const flushChapterSaveRef = useRef(flushChapterSave);

  useEffect(() => {
    activeNodeIdRef.current = activeNodeId;
  }, [activeNodeId]);

  const placeBootRef = useRef(false);
  useEffect(() => {
    if (placeBootRef.current) return;
    placeBootRef.current = true;
    const place = readRememberedReadingPlace(documentId);
    if (!place || place.chapterId === activeNodeIdRef.current) return;
    if (!findDocumentNode(nodesRef.current, place.chapterId)) return;
    selectNode(place.chapterId);
  }, [documentId, selectNode]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    saveActiveContentRef.current = saveActiveContent;
  }, [saveActiveContent]);

  useEffect(() => {
    queueChapterSaveRef.current = queueChapterSave;
    scheduleCloudSaveRef.current = scheduleCloudSave;
    flushChapterSaveRef.current = flushChapterSave;
  }, [flushChapterSave, queueChapterSave, scheduleCloudSave]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      TextStyleKit.configure({
        lineHeight: false,
      }),
      MobileIgnoredPageBreak,
      MobileIgnoredSceneBreak,
      SapienteBriefing,
      MobileIgnoredAnnotation,
      StructureSkeleton,
      TextCursor,
    ],
    content: prepareMobileContent(activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT),
    editorProps: {
      attributes: {
        class:
          "min-h-[55dvh] px-1 py-3 text-[1.0625rem] leading-relaxed text-ink outline-none",
        spellcheck: "true",
        lang: "pt-BR",
      },
    },
    onUpdate: ({ editor: current }) => {
      const json = current.getJSON();
      const chapterId = activeNodeIdRef.current;
      saveActiveContentRef.current(json);
      rememberChapterContent(chapterId, json, { dirty: true });
      queueChapterSaveRef.current(chapterId, json);

      const total = countManuscriptWords(nodesRef.current, {
        id: chapterId,
        text: extractCountableText(json),
      });
      const previous = lastTotalRef.current;
      lastTotalRef.current = total;
      if (previous != null && total > previous) {
        void addDailyWords(total - previous);
      }
    },
  });

  usePersistReadingPlace(documentId, activeNodeId, editor);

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
    if (!editor) return;
    const instance = editor;
    const hydrateKey = `${documentId}:${activeNodeId}`;
    if (hydratedKeyRef.current === hydrateKey) return;

    let cancelled = false;
    const activeContent = activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT;

    function applyContent(content: JSONContent, dirty = false) {
      if (cancelled || instance.isDestroyed) return;
      holdReadingPlace(documentId);
      instance.commands.setContent(
        prepareMobileContent(stripInvalidAnnotationMarksFromJSON(content)),
        { emitUpdate: false },
      );
      if (passageRef.current?.chapterId !== activeNodeId) {
        restoreReadingPlace(instance, documentId, activeNodeId);
      }
      rememberChapterContent(
        activeNodeId,
        instance.getJSON(),
        dirty ? { dirty: true } : undefined,
      );
      hydratedKeyRef.current = hydrateKey;
      lastTotalRef.current = countManuscriptWords(nodesRef.current, {
        id: activeNodeId,
        text: extractCountableText(instance.getJSON()),
      });
    }

    const draft = readLocalDraft(activeNodeId);
    const cached = recalledChapterContent(activeNodeId);
    const dirty = Boolean(draft) || chapterHasLocalEdits(activeNodeId);
    applyContent(draft?.content ?? cached ?? activeContent, dirty);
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
  }, [activeDocument?.content, activeNodeId, documentId, editor]);

  useBetaPassageAnchor({
    editor,
    documentId,
    activeNodeId,
    passage: passageAnchor,
    ready: true,
    onDone: () => onPassageAnchored?.(),
  });

  useEffect(() => {
    return () => {
      if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    };
  }, []);

  function persistTitle(nextTitle: string) {
    if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    titleTimerRef.current = setTimeout(() => {
      void updateOwnedDocument(documentId, { title: nextTitle });
    }, 400);
  }

  const marks = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) {
        return { bold: false, italic: false, heading: false, words: 0 };
      }
      return {
        bold: instance.isActive("bold"),
        italic: instance.isActive("italic"),
        heading: instance.isActive("heading", { level: 2 }),
        words: countWords(extractCountableText(instance.getJSON())),
      };
    },
  });

  return (
    <div className="flex h-dvh min-h-dvh flex-col bg-linear-to-br from-paper via-paper to-ink/20">
      <header className="relative z-30 flex items-center gap-2 border-b border-white/40 bg-white/55 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg">
        <Link
          href={ORIGINAIS_HREF}
          aria-label="Voltar aos originais"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-ink/70"
        >
          <ArrowLeft className="size-5" strokeWidth={1.6} />
        </Link>
        <input
          value={title}
          onChange={(event) => {
            const value = event.target.value;
            setTitle(value);
            persistTitle(value);
          }}
          onBlur={() => {
            const normalized = title.trim() || "Sem título";
            setTitle(normalized);
            persistTitle(normalized);
          }}
          aria-label="Título do original"
          className="min-w-0 flex-1 bg-transparent text-base font-medium tracking-tight text-ink outline-none"
        />
        <SaveStateLabel state={saveState} />
        <DrawerStatusMenu
          documentId={documentId}
          initialStatus={initialStatus}
          onSave={() => flushChapterSaveRef.current()}
        />
      </header>

      <div
        data-editor-scroll
        className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex gap-3 rounded-3xl border border-white/50 bg-white/70 p-4 shadow-sm shadow-black/5">
          <Monitor className="mt-0.5 size-4 shrink-0 text-ink/55" strokeWidth={1.6} />
          <p className="text-sm leading-relaxed text-ink/70">
            Editor simples para celular e tablet. Quebras de página, quebras de
            cena, o bloco do Sapiente e as anotações não aparecem aqui; o texto
            continua editável e essas marcações permanecem no original. A
            estrutura, a trama e as ferramentas do escritório ficam no
            computador.
          </p>
        </div>

        {chapters.length > 1 ? (
          <label className="mt-4 block">
            <span className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
              Capítulo
            </span>
            <select
              value={activeNodeId}
              onChange={(event) => selectNode(event.target.value)}
              className="mt-2 h-12 w-full rounded-2xl border border-white/50 bg-white/70 px-3 text-sm text-ink shadow-sm shadow-black/5 outline-none"
            >
              {chapters.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.title}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="mt-4 text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
            {chapters[0]?.title ?? "Texto"}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-1">
          <FormatButton
            label="Negrito"
            active={marks?.bold ?? false}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold className="size-4" strokeWidth={1.7} />
          </FormatButton>
          <FormatButton
            label="Itálico"
            active={marks?.italic ?? false}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic className="size-4" strokeWidth={1.7} />
          </FormatButton>
          <FormatButton
            label="Título"
            active={marks?.heading ?? false}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Type className="size-4" strokeWidth={1.7} />
          </FormatButton>
          <button
            type="button"
            onClick={() => {
              if (!editor || editor.isDestroyed) return;
              const full = editor.getJSON();
              if (countWords(extractCountableText(full)) <= 0) {
                setTastingPassage({
                  content: null,
                  blocked: "Este capítulo ainda não tem texto.",
                });
                return;
              }
              const slice = truncateJsonContent(full, MAX_TASTING_WORDS);
              if (slice.wordCount <= 0) {
                setTastingPassage({
                  content: null,
                  blocked: "Este capítulo ainda não tem texto.",
                });
                return;
              }
              setTastingPassage({ content: slice.content, words: slice.wordCount });
            }}
            className="inline-flex h-11 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper shadow-lg shadow-black/15"
          >
            Degustação
          </button>
          <span className="ml-auto text-xs text-ink/45 tabular-nums">
            {(marks?.words ?? 0) === 1
              ? "1 palavra"
              : `${marks?.words ?? 0} palavras`}
          </span>
        </div>

        <div className="mt-2 rounded-3xl border border-white/50 bg-white/80 px-4 py-2 shadow-sm shadow-black/5 [&_.ProseMirror]:outline-none [&_.ProseMirror_h2]:mt-6 [&_.ProseMirror_h2]:text-xl [&_.ProseMirror_h2]:font-medium [&_.ProseMirror_p+p]:mt-4 [&_.ProseMirror_strong]:font-bold [&_.mobile-ignored-node]:hidden">
          <EditorContent editor={editor} />
        </div>
        {editor ? <SuggestionDock editor={editor} placement="corner" /> : null}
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
      </div>
    </div>
  );
}

function FormatButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-2xl transition",
        active ? "bg-ink text-paper" : "bg-white/70 text-ink/70",
      )}
    >
      {children}
    </button>
  );
}

function listChapters(nodes: ManuscriptNode[]): { id: string; title: string }[] {
  const chapters: { id: string; title: string }[] = [];
  for (const node of nodes) {
    if (node.type === "document") {
      chapters.push({ id: node.id, title: node.title });
      continue;
    }
    chapters.push(...listChapters(node.children));
  }
  return chapters;
}

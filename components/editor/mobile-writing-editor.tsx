"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { EditorContent, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useDebouncedCallback } from "use-debounce";
import { ArrowLeft, Bold, Italic, Loader2, Monitor, Type } from "lucide-react";
import { useManuscript } from "@/components/editor/manuscript-provider";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import {
  countWords,
  extractCountableText,
} from "@/lib/db";
import {
  persistChapterContent,
  recalledChapterContent,
  rememberChapterContent,
  chapterHasLocalEdits,
} from "@/lib/documents/chapter-cache";
import { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/types";
import { stripInvalidAnnotationMarksFromJSON } from "@/lib/editor/annotation";
import { addDailyWords, countManuscriptWords } from "@/lib/writing-activity";
import type { ManuscriptNode } from "@/lib/manuscript/types";
import { getChapterContent, updateOwnedDocument } from "@/src/actions/documents";
import { cn } from "@/lib/utils";

const AUTOSAVE_MS = 1500;

export function MobileWritingEditor({
  documentId,
  initialTitle,
}: {
  documentId: string;
  initialTitle: string;
}) {
  const {
    nodes,
    activeNodeId,
    activeDocument,
    selectNode,
    saveActiveContent,
    registerContentSource,
    registerCancelSave,
  } = useManuscript();
  const chapters = useMemo(() => listChapters(nodes), [nodes]);
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved">("saved");
  const activeNodeIdRef = useRef(activeNodeId);
  const nodesRef = useRef(nodes);
  const saveActiveContentRef = useRef(saveActiveContent);
  const hydratedKeyRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const fetchedRef = useRef(new Set<string>());
  const lastTotalRef = useRef<number | null>(null);
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeNodeIdRef.current = activeNodeId;
  }, [activeNodeId]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    saveActiveContentRef.current = saveActiveContent;
  }, [saveActiveContent]);

  const persistChapter = useDebouncedCallback((chapterId: string, content: JSONContent) => {
    setSaveState("saving");
    void persistChapterContent(chapterId, content)
      .then((result) => {
        setSaveState(result?.ok === false ? "unsaved" : "saved");
      })
      .catch(() => setSaveState("unsaved"));
  }, AUTOSAVE_MS);

  const persistRef = useRef(persistChapter);
  useEffect(() => {
    persistRef.current = persistChapter;
  }, [persistChapter]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2] },
      }),
    ],
    content: activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT,
    editorProps: {
      attributes: {
        class:
          "min-h-[55dvh] px-1 py-3 text-[1.0625rem] leading-relaxed text-ink outline-none",
        spellcheck: "true",
        lang: "pt-BR",
      },
    },
    onUpdate: ({ editor: current }) => {
      dirtyRef.current = true;
      setSaveState("unsaved");
      const json = current.getJSON();
      const chapterId = activeNodeIdRef.current;
      saveActiveContentRef.current(json);
      rememberChapterContent(chapterId, json, { dirty: true });
      persistRef.current(chapterId, json);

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

  useEffect(() => {
    if (!editor) return;
    return registerContentSource(() => editor.getJSON());
  }, [editor, registerContentSource]);

  useEffect(() => {
    return registerCancelSave(() => {
      persistRef.current.flush();
    });
  }, [registerCancelSave]);

  useEffect(() => {
    if (!editor) return;
    const instance = editor;

    function flush() {
      if (!hydratedKeyRef.current || instance.isDestroyed) return;
      persistRef.current.flush();
      const json = instance.getJSON();
      saveActiveContentRef.current(json);
      void persistChapterContent(activeNodeIdRef.current, json);
    }

    function onVisibility() {
      if (window.document.visibilityState === "hidden") flush();
    }

    window.addEventListener("pagehide", flush);
    window.document.addEventListener("visibilitychange", onVisibility);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      window.document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const instance = editor;
    const hydrateKey = `${documentId}:${activeNodeId}`;
    if (hydratedKeyRef.current === hydrateKey) return;

    let cancelled = false;
    dirtyRef.current = false;
    const activeContent = activeDocument?.content ?? EMPTY_DOCUMENT_CONTENT;

    function applyContent(content: JSONContent) {
      if (cancelled || instance.isDestroyed) return;
      instance.commands.setContent(stripInvalidAnnotationMarksFromJSON(content), {
        emitUpdate: false,
      });
      rememberChapterContent(activeNodeId, instance.getJSON());
      hydratedKeyRef.current = hydrateKey;
      lastTotalRef.current = countManuscriptWords(nodesRef.current, {
        id: activeNodeId,
        text: extractCountableText(instance.getJSON()),
      });
    }

    const cached = recalledChapterContent(activeNodeId);
    applyContent(cached ?? activeContent);
    if (chapterHasLocalEdits(activeNodeId)) dirtyRef.current = true;

    if (fetchedRef.current.has(hydrateKey)) {
      return () => {
        cancelled = true;
      };
    }

    fetchedRef.current.add(hydrateKey);
    void getChapterContent(activeNodeId).then((result) => {
      if (cancelled || instance.isDestroyed || dirtyRef.current) return;
      if (hydratedKeyRef.current !== hydrateKey) return;
      if (!result.content) return;
      applyContent(result.content);
    });

    return () => {
      cancelled = true;
    };
  }, [activeDocument?.content, activeNodeId, documentId, editor]);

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
        words: countWords(instance.getText()),
      };
    },
  });

  return (
    <div className="flex h-dvh min-h-dvh flex-col bg-linear-to-br from-paper via-paper to-ink/20">
      <header className="flex items-center gap-2 border-b border-white/40 bg-white/55 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg">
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
        <span className="shrink-0 text-[11px] text-ink/45">
          {saveState === "saving" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : saveState === "unsaved" ? (
            "Salvando"
          ) : (
            "Salvo"
          )}
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-3 rounded-3xl border border-white/50 bg-white/70 p-4 shadow-sm shadow-black/5">
          <Monitor className="mt-0.5 size-4 shrink-0 text-ink/55" strokeWidth={1.6} />
          <p className="text-sm leading-relaxed text-ink/70">
            Editor simples para celular e tablet. A estrutura, a trama e as
            ferramentas do escritório ficam no computador — deitar a tela não
            abre esse escritório.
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

        <div className="mt-3 flex items-center gap-1">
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
          <span className="ml-auto text-xs text-ink/45 tabular-nums">
            {(marks?.words ?? 0) === 1
              ? "1 palavra"
              : `${marks?.words ?? 0} palavras`}
          </span>
        </div>

        <div className="mt-2 rounded-3xl border border-white/50 bg-white/80 px-4 py-2 shadow-sm shadow-black/5 [&_.ProseMirror]:outline-none [&_.ProseMirror_h2]:mt-6 [&_.ProseMirror_h2]:text-xl [&_.ProseMirror_h2]:font-medium [&_.ProseMirror_p+p]:mt-4">
          <EditorContent editor={editor} />
        </div>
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

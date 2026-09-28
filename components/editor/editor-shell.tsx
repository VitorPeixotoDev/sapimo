"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowLeft, PanelLeft, PanelLeftClose } from "lucide-react";
import {
  AnnotationSidebar,
  type AnnotationsApi,
} from "@/components/editor/annotation-sidebar";
import { OutlineNav } from "@/components/editor/outline-nav";
import { WordCountGoal } from "@/components/editor/word-count-goal";
import { useWorkspace } from "@/components/editor/workspace-provider";
import { DrawerStatusMenu } from "@/components/editor/drawer-status-menu";
import {
  EditorStatusBar,
  EditorUndoButtons,
  SaveStateLabel,
  type WriterChrome,
} from "@/components/editor/editor-status-bar";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import { countWords } from "@/lib/db";
import {
  sanitizeDocumentWorkspace,
  type DocumentWorkspace,
} from "@/lib/documents/workspace";
import {
  getDocumentWorkspace,
  patchDocumentWorkspace,
  seedDocumentWorkspace,
  subscribeDocumentWorkspace,
} from "@/lib/documents/workspace-store";
import { getActiveDocument, toManuscript } from "@/lib/manuscript";
import type { DocumentStatus } from "@/lib/documents/status";
import type { DocumentContent } from "@/lib/documents/types";
import { updateOwnedDocument } from "@/src/actions/documents";

type EditorChromeContextValue = {
  setWordCount: (count: number) => void;
  annotationsOpen: boolean;
  setAnnotationsOpen: (open: boolean | ((current: boolean) => boolean)) => void;
  setAnnotationsApi: (api: AnnotationsApi | null) => void;
  setWriterChrome: (chrome: WriterChrome | null) => void;
};

const EditorChromeContext = createContext<EditorChromeContextValue | null>(null);

export function useEditorChrome() {
  const context = useContext(EditorChromeContext);
  if (!context) {
    throw new Error("useEditorChrome deve ser usado dentro de EditorShell.");
  }
  return context;
}

type EditorShellProps = {
  docId: string;
  initialTitle: string;
  initialStatus: DocumentStatus;
  initialContent: DocumentContent;
  initialWorkspace?: DocumentWorkspace;
  children: React.ReactNode;
  userMenu?: React.ReactNode;
};

export function EditorShell({
  docId,
  initialTitle,
  initialStatus,
  initialContent,
  initialWorkspace,
  children,
  userMenu,
}: EditorShellProps) {
  seedDocumentWorkspace(docId, initialWorkspace);
  const serverWorkspace = useRef(sanitizeDocumentWorkspace(initialWorkspace));
  const { mode } = useWorkspace();
  const immersive = mode === "offensive" || mode === "book";
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const workspace = useSyncExternalStore(
    (onStoreChange) => subscribeDocumentWorkspace(docId, onStoreChange),
    () => getDocumentWorkspace(docId, initialWorkspace),
    () => serverWorkspace.current,
  );
  const annotationsOpen = workspace.annotationsOpen;
  const setAnnotationsOpen = useCallback(
    (open: boolean | ((current: boolean) => boolean)) => {
      const current = getDocumentWorkspace(docId).annotationsOpen;
      const next = typeof open === "function" ? open(current) : open;
      patchDocumentWorkspace(docId, { annotationsOpen: next });
    },
    [docId],
  );
  const [annotationsApi, setAnnotationsApi] = useState<AnnotationsApi | null>(null);
  const [writerChrome, setWriterChrome] = useState<WriterChrome | null>(null);
  const [draftTitle, setDraftTitle] = useState(initialTitle);
  const [wordCount, setWordCountState] = useState(() =>
    countWords(getActiveDocument(toManuscript(initialContent))?.content),
  );
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setWordCount = useCallback((count: number) => {
    setWordCountState(count);
  }, []);

  const chrome = useMemo(
    () => ({
      setWordCount,
      annotationsOpen,
      setAnnotationsOpen,
      setAnnotationsApi,
      setWriterChrome,
    }),
    [annotationsOpen, setAnnotationsOpen, setWordCount],
  );

  useEffect(() => {
    return () => {
      if (titleTimerRef.current) {
        clearTimeout(titleTimerRef.current);
      }
    };
  }, [docId]);

  function persistTitle(nextTitle: string) {
    if (titleTimerRef.current) {
      clearTimeout(titleTimerRef.current);
    }

    titleTimerRef.current = setTimeout(() => {
      void updateOwnedDocument(docId, {
        title: nextTitle,
      });
    }, 400);
  }

  return (
    <EditorChromeContext.Provider value={chrome}>
      <div className="bg-background flex h-screen overflow-hidden">
        <aside
          data-preserve-editor-focus
          className={`border-border bg-sidebar text-sidebar-foreground flex shrink-0 flex-col overflow-hidden border-r transition-[width] duration-200 ${
            sidebarOpen && !immersive ? "w-64" : "pointer-events-none w-0 border-r-0"
          }`}
        >
          <div className="flex h-full w-64 min-h-0 flex-col px-4 py-4">
            <div className="flex items-center gap-2">
              <Link
                href={ORIGINAIS_HREF}
                aria-label="Voltar aos originais"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-sidebar-accent hover:text-foreground"
              >
                <ArrowLeft className="size-4" />
              </Link>
              <Link
                href={ORIGINAIS_HREF}
                className="text-muted-foreground hover:text-foreground text-xs tracking-wide uppercase"
              >
                SAPIMO
              </Link>
            </div>
            <OutlineNav docId={docId} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            data-preserve-editor-focus
            className="border-border relative z-30 flex h-12 shrink-0 items-center gap-3 border-b px-3"
          >
            {sidebarOpen && !immersive ? null : (
              <Link
                href={ORIGINAIS_HREF}
                aria-label="Voltar aos originais"
                data-preserve-editor-focus
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 hover:text-ink"
              >
                <ArrowLeft className="size-4" />
              </Link>
            )}
            <button
              type="button"
              aria-label={sidebarOpen && !immersive ? "Recolher índice" : "Mostrar índice"}
              onClick={() => setSidebarOpen((open) => !open)}
              disabled={immersive}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 hover:text-ink disabled:opacity-50"
            >
              {sidebarOpen && !immersive ? (
                <PanelLeftClose className="size-4" />
              ) : (
                <PanelLeft className="size-4" />
              )}
            </button>
            {writerChrome && !immersive ? <EditorUndoButtons chrome={writerChrome} /> : null}
            <input
              value={draftTitle}
              onChange={(event) => {
                const value = event.target.value;
                setDraftTitle(value);
                persistTitle(value);
              }}
              onBlur={() => {
                const normalized = draftTitle.trim() || "Sem título";
                setDraftTitle(normalized);
                persistTitle(normalized);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              aria-label="Título do documento"
              data-allow-editor-blur
              className="min-w-0 flex-1 bg-transparent text-sm font-medium tracking-tight outline-none"
            />
            {writerChrome ? <SaveStateLabel state={writerChrome.saveState} /> : null}
            <DrawerStatusMenu
              documentId={docId}
              initialStatus={initialStatus}
              onSave={writerChrome?.flushSave}
            />
            <WordCountGoal count={wordCount} />
            {userMenu}
          </header>
          <div className="flex min-h-0 min-w-0 flex-1">
            <div data-editor-scroll className="min-h-0 min-w-0 flex-1 overflow-y-auto">
              {children}
            </div>
            <AnnotationSidebar
              open={annotationsOpen}
              onClose={() => setAnnotationsOpen(false)}
              api={annotationsApi}
            />
          </div>
          {writerChrome && mode !== "book" ? <EditorStatusBar chrome={writerChrome} /> : null}
        </div>
      </div>
    </EditorChromeContext.Provider>
  );
}

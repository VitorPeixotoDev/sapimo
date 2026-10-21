"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useEditorState, type Editor } from "@tiptap/react";
import { Lightbulb, X } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  STRUCTURE_SKELETON_DELETE_EVENT,
  updateStructureSkeleton,
} from "@/lib/editor/structure-skeleton-extension";
import { readStructureSkeleton } from "@/lib/sapiente/skeleton";

export function SuggestionDock({
  editor,
  placement = "rail",
  offsetRight = 0,
}: {
  editor: Editor;
  placement?: "rail" | "corner";
  offsetRight?: number;
}) {
  const skeleton = useEditorState({
    editor,
    selector: ({ editor: instance }) =>
      instance ? readStructureSkeleton(instance.getJSON()) : null,
  });
  const [peek, setPeek] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const root = editor.view.dom;
    function onDeleteRequest() {
      setConfirmDelete(true);
    }
    root.addEventListener(STRUCTURE_SKELETON_DELETE_EVENT, onDeleteRequest);
    return () => {
      root.removeEventListener(STRUCTURE_SKELETON_DELETE_EVENT, onDeleteRequest);
    };
  }, [editor]);

  useEffect(() => {
    if (!skeleton?.collapsed) setPeek(false);
  }, [skeleton?.collapsed, skeleton?.text]);

  if (!skeleton?.collapsed) {
    return confirmDelete ? (
      <DeleteSuggestionDialog
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          updateStructureSkeleton(editor, "delete");
          setConfirmDelete(false);
          setPeek(false);
        }}
      />
    ) : null;
  }

  const rail = placement === "rail";

  return (
    <>
      <div
        className={rail ? "relative" : "fixed z-40 flex flex-col items-end gap-2"}
        style={rail ? undefined : { right: 16 + offsetRight, bottom: 16 }}
        data-preserve-editor-focus
      >
        {peek ? (
          <div
            className={cn(
              "w-[min(calc(100vw-2rem),20rem)] rounded-3xl border border-white/50 bg-white/85 p-4 text-ink shadow-xl shadow-black/10 backdrop-blur-lg",
              rail && "absolute top-0 right-[calc(100%+0.75rem)]",
            )}
          >
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 text-[11px] font-medium tracking-[0.16em] text-ink/45 uppercase">
                Sugestão
              </p>
              <button
                type="button"
                aria-label="Fechar sugestão"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setPeek(false)}
                className="inline-flex size-7 items-center justify-center rounded-full text-ink/45 transition hover:bg-ink/5 hover:text-ink"
              >
                <X className="size-3.5" strokeWidth={1.7} />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">{skeleton.text}</p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  updateStructureSkeleton(editor, { collapsed: false });
                  setPeek(false);
                }}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-2xl border border-white/50 bg-white/70 px-3 text-sm font-medium text-ink transition hover:bg-white"
              >
                Mostrar no capítulo
              </button>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-10 items-center justify-center rounded-2xl px-3 text-sm font-medium text-ink/55 transition hover:text-ink"
              >
                Excluir
              </button>
            </div>
          </div>
        ) : null}
        {rail ? (
          <Tooltip>
            <TooltipTrigger
              delay={200}
              aria-expanded={peek}
              aria-label={peek ? "Recolher sugestão" : "Abrir sugestão"}
              onMouseDown={(event) => event.preventDefault()}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => setPeek((open) => !open)}
              className={cn(
                "flex size-9 items-center justify-center rounded-full border border-gray-200/80 bg-white/70 text-gray-400 shadow-sm backdrop-blur-sm transition-all hover:opacity-100 hover:text-gray-700",
                peek ? "bg-white text-gray-800 opacity-100" : "opacity-70",
              )}
            >
              <Lightbulb className="size-4" strokeWidth={1.7} />
            </TooltipTrigger>
            <TooltipContent
              side="left"
              sideOffset={10}
              className="rounded-full border border-gray-100 bg-white px-3 py-1 text-xs font-medium text-gray-600 shadow-md [&>*:last-child]:hidden"
            >
              Sugestão
            </TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            aria-expanded={peek}
            aria-label={peek ? "Recolher sugestão" : "Abrir sugestão"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setPeek((open) => !open)}
            className="inline-flex h-11 items-center rounded-full border border-white/50 bg-white/85 px-4 text-sm font-medium text-ink shadow-lg shadow-black/10 backdrop-blur-md transition hover:bg-white"
          >
            Sugestão
          </button>
        )}
      </div>
      {confirmDelete ? (
        <DeleteSuggestionDialog
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            updateStructureSkeleton(editor, "delete");
            setConfirmDelete(false);
            setPeek(false);
          }}
        />
      ) : null}
    </>
  );
}

function DeleteSuggestionDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Sugestão
        </p>
        <h2
          id={titleId}
          className="mt-2 text-2xl font-medium tracking-tight text-ink"
        >
          Excluir esta sugestão?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          Ela sai deste capítulo. Essa ação não pode ser desfeita.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
          >
            Excluir sugestão
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

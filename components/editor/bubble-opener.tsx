"use client";

import type { Editor } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import { FileText, Sparkles, StickyNote } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SAPIENTE_LABEL } from "@/lib/sapiente/constants";
import { wordAtCursor } from "@/lib/spellcheck/words";
import { cn } from "@/lib/utils";

export const FLOATING_RAIL_INSET = 52;

type BubbleOpenerProps = {
  editor: Editor;
  offsetRight?: number;
  bubbleVisible?: boolean;
  annotationCount?: number;
  annotationsOpen?: boolean;
  sapienteOpen?: boolean;
  onForceShow: () => void;
  onToggleAnnotations?: () => void;
  onToggleSapiente?: () => void;
};

export function BubbleOpener({
  editor,
  offsetRight = 0,
  bubbleVisible = false,
  annotationCount = 0,
  annotationsOpen = false,
  sapienteOpen = false,
  onForceShow,
  onToggleAnnotations,
  onToggleSapiente,
}: BubbleOpenerProps) {
  function openBubble() {
    const range = wordAtCursor(editor.state);
    editor.commands.focus();

    if (range) {
      const selection = TextSelection.create(editor.state.doc, range.from, range.to);
      editor.view.dispatch(editor.state.tr.setSelection(selection));
      return;
    }

    onForceShow();
  }

  return (
    <div
      className="fixed top-16 z-40 flex flex-col items-center gap-2"
      style={{ right: 12 + offsetRight }}
      data-preserve-editor-focus
    >
      <Tooltip>
        <TooltipTrigger
          delay={200}
          aria-label="Abrir menu de formatação"
          aria-pressed={bubbleVisible}
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => event.preventDefault()}
          onClick={openBubble}
          className={cn(
            "flex size-9 items-center justify-center rounded-full border border-gray-200/80 bg-white/70 text-gray-400 shadow-sm backdrop-blur-sm transition-all hover:opacity-100 hover:text-gray-700",
            bubbleVisible ? "bg-white text-gray-800 opacity-100" : "opacity-70",
          )}
        >
          <FileText className="size-4" />
        </TooltipTrigger>
        <TooltipContent
          side="left"
          sideOffset={10}
          className="rounded-full border border-gray-100 bg-white px-3 py-1 text-xs font-medium text-gray-600 shadow-md [&>*:last-child]:hidden"
        >
          Formatação
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          delay={200}
          aria-label={sapienteOpen ? "Fechar Sapiente" : `Abrir ${SAPIENTE_LABEL}`}
          aria-pressed={sapienteOpen}
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => onToggleSapiente?.()}
          className={cn(
            "flex size-9 items-center justify-center rounded-full border border-gray-200/80 bg-white/70 text-gray-400 shadow-sm backdrop-blur-sm transition-all hover:opacity-100 hover:text-gray-700",
            sapienteOpen ? "bg-white text-gray-800 opacity-100" : "opacity-70",
          )}
        >
          <Sparkles className="size-4" strokeWidth={1.7} />
        </TooltipTrigger>
        <TooltipContent
          side="left"
          sideOffset={10}
          className="rounded-full border border-gray-100 bg-white px-3 py-1 text-xs font-medium text-gray-600 shadow-md [&>*:last-child]:hidden"
        >
          Sapiente
        </TooltipContent>
      </Tooltip>

      <Tooltip>
          <TooltipTrigger
            delay={200}
            aria-label={annotationsOpen ? "Fechar anotações" : "Ver anotações"}
            aria-pressed={annotationsOpen}
            onMouseDown={(event) => event.preventDefault()}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => onToggleAnnotations?.()}
            className={cn(
              "relative flex size-9 items-center justify-center rounded-full border border-gray-200/80 bg-white/70 text-gray-400 shadow-sm backdrop-blur-sm transition-all hover:opacity-100 hover:text-gray-700",
              annotationsOpen ? "bg-white text-gray-800 opacity-100" : "opacity-70",
            )}
          >
            <StickyNote className="size-4" strokeWidth={1.7} />
            {annotationCount > 0 ? (
              <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-gray-900 px-1 text-[10px] leading-4 font-semibold text-white">
                {annotationCount}
              </span>
            ) : null}
          </TooltipTrigger>
          <TooltipContent
            side="left"
            sideOffset={10}
            className="rounded-full border border-gray-100 bg-white px-3 py-1 text-xs font-medium text-gray-600 shadow-md [&>*:last-child]:hidden"
          >
            Anotações
          </TooltipContent>
        </Tooltip>
    </div>
  );
}

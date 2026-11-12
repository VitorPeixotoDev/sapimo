"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { Editor } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import { FileText, StickyNote } from "lucide-react";
import { SapoMark } from "@/components/editor/sapo-mark";
import { SubscriberPaywallLabel } from "@/components/subscription/subscriber-access";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AnnotationStore } from "@/lib/editor/annotation-store";
import { wordAtCursor } from "@/lib/spellcheck/words";
import { cn } from "@/lib/utils";

export const FLOATING_RAIL_INSET = 52;

function subscribeNothing(listener: () => void) {
  void listener;
  return () => {};
}

type BubbleOpenerProps = {
  editor: Editor;
  offsetRight?: number;
  bubbleVisible?: boolean;
  annotationStore?: AnnotationStore | null;
  annotationsOpen?: boolean;
  sapienteOpen?: boolean;
  sapienteLocked?: boolean;
  onForceShow: () => void;
  onToggleAnnotations?: () => void;
  onToggleSapiente?: () => void;
  children?: ReactNode;
};

export function BubbleOpener({
  editor,
  offsetRight = 0,
  bubbleVisible = false,
  annotationStore = null,
  annotationsOpen = false,
  sapienteOpen = false,
  sapienteLocked = false,
  onForceShow,
  onToggleAnnotations,
  onToggleSapiente,
  children,
}: BubbleOpenerProps) {
  const annotationCount = useSyncExternalStore(
    annotationStore ? annotationStore.subscribe : subscribeNothing,
    () => annotationStore?.getSnapshot().items.length ?? 0,
    () => annotationStore?.getServerSnapshot().items.length ?? 0,
  );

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

      <div className="flex flex-col items-center gap-1">
      <Tooltip>
        <TooltipTrigger
          delay={200}
          aria-label={
            sapienteLocked
              ? "Auxiliar de escrita. Liberado via pagamento."
              : sapienteOpen
                ? "Fechar briefing do Sapo"
                : "Ver o briefing do Sapo"
          }
          aria-haspopup={sapienteLocked ? "dialog" : undefined}
          aria-pressed={sapienteLocked ? undefined : sapienteOpen}
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => onToggleSapiente?.()}
          className={cn(
            "flex size-12 items-center justify-center rounded-full bg-ink text-paper shadow-lg shadow-black/20 transition hover:opacity-90",
            sapienteOpen && !sapienteLocked && "ring-2 ring-ink/40 ring-offset-2",
          )}
        >
          <SapoMark onDark className="size-7" />
        </TooltipTrigger>
        <TooltipContent
          side="left"
          sideOffset={10}
          className="rounded-full border border-gray-100 bg-white px-3 py-1 text-xs font-medium text-gray-600 shadow-md [&>*:last-child]:hidden"
        >
          {sapienteLocked ? "Assinatura" : "Sapo"}
        </TooltipContent>
      </Tooltip>
      {sapienteLocked ? <SubscriberPaywallLabel /> : null}
      </div>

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
      {children}
    </div>
  );
}

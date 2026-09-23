"use client";

import { Redo2, Undo2 } from "lucide-react";
import { ZOOM_PRESETS, zoomLabel, type ZoomValue } from "@/lib/editor/zoom";
import { withShortcut } from "@/lib/editor/mod-key";
import { formatWordCount } from "@/lib/writing-activity";
import { cn } from "@/lib/utils";

export type SaveState = "saved" | "saving" | "unsaved";

export type WriterChrome = {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  saveState: SaveState;
  pageCount: number;
  currentPage: number;
  selectionWords: number;
  selectionCharacters: number;
  selectionCharactersWithoutSpaces: number;
  chapterWords: number;
  chapterCharacters: number;
  chapterCharactersWithoutSpaces: number;
  zoom: ZoomValue;
  setZoom: (zoom: ZoomValue) => void;
  paged: boolean;
  onFind: () => void;
  onGoToPage: (page: number) => void;
};

function saveLabel(state: SaveState) {
  if (state === "saving") return "A guardar…";
  if (state === "unsaved") return "Não guardado";
  return "Guardado";
}

export function EditorStatusBar({ chrome }: { chrome: WriterChrome }) {
  return (
    <div
      data-preserve-editor-focus
      className="border-border flex h-9 shrink-0 items-center gap-2 overflow-x-auto border-t px-3 text-[11px] text-ink/60"
    >
      {chrome.paged ? (
        <button
          type="button"
          onClick={() => {
            const raw = window.prompt("Ir para a página", String(chrome.currentPage));
            const page = Number.parseInt(raw ?? "", 10);
            if (Number.isInteger(page)) chrome.onGoToPage(page);
          }}
          className="rounded-xl px-2 py-1 tabular-nums transition hover:bg-white/70 hover:text-ink"
        >
          Página {chrome.currentPage} / {chrome.pageCount}
        </button>
      ) : (
        <span className="px-2 py-1">Rascunho</span>
      )}

      <span className="tabular-nums whitespace-nowrap">
        {formatWordCount(chrome.chapterWords)} palavras ·{" "}
        {formatWordCount(chrome.chapterCharacters)} caracteres com espaços ·{" "}
        {formatWordCount(chrome.chapterCharactersWithoutSpaces)} sem espaços
        {chrome.selectionWords > 0
          ? ` · seleção: ${formatWordCount(chrome.selectionWords)} palavras · ${formatWordCount(chrome.selectionCharacters)} caracteres com espaços · ${formatWordCount(chrome.selectionCharactersWithoutSpaces)} sem espaços`
          : ""}
      </span>

      <span>pt-BR</span>

      <button
        type="button"
        onClick={chrome.onFind}
        className="rounded-xl px-2 py-1 transition hover:bg-white/70 hover:text-ink"
      >
        {withShortcut("Localizar", "Mod-f")}
      </button>

      <span className="ml-auto flex items-center gap-1">
        <span
          className={cn(
            chrome.saveState === "unsaved" && "text-amber-700",
            chrome.saveState === "saving" && "text-ink/45",
          )}
        >
          {saveLabel(chrome.saveState)}
        </span>
        <span className="h-4 w-px bg-ink/10" />
        {ZOOM_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            aria-pressed={zoomLabel(chrome.zoom) === preset.label}
            onClick={() => chrome.setZoom(preset.value)}
            className={cn(
              "rounded-xl px-2 py-1 transition hover:bg-white/70 hover:text-ink",
              zoomLabel(chrome.zoom) === preset.label && "bg-white/80 text-ink",
            )}
          >
            {preset.label}
          </button>
        ))}
      </span>
    </div>
  );
}

export function EditorUndoButtons({ chrome }: { chrome: WriterChrome }) {
  return (
    <div className="flex items-center gap-1" data-preserve-editor-focus>
      <button
        type="button"
        aria-label={withShortcut("Desfazer", "Mod-z")}
        title={withShortcut("Desfazer", "Mod-z")}
        disabled={!chrome.canUndo}
        onClick={chrome.undo}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 hover:text-ink disabled:opacity-40"
      >
        <Undo2 className="size-4" />
      </button>
      <button
        type="button"
        aria-label={withShortcut("Refazer", "Mod-y")}
        title={withShortcut("Refazer", "Mod-y")}
        disabled={!chrome.canRedo}
        onClick={chrome.redo}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 hover:text-ink disabled:opacity-40"
      >
        <Redo2 className="size-4" />
      </button>
    </div>
  );
}

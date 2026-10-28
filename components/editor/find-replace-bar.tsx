"use client";

import { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { shortcutHint } from "@/lib/editor/mod-key";
import { cn } from "@/lib/utils";

type FindReplaceBarProps = {
  open: boolean;
  replaceOpen: boolean;
  query: string;
  replacement: string;
  matchCase: boolean;
  wholeWord: boolean;
  current: number;
  total: number;
  onQueryChange: (value: string) => void;
  onReplacementChange: (value: string) => void;
  onMatchCaseChange: (value: boolean) => void;
  onWholeWordChange: (value: boolean) => void;
  onNext: () => void;
  onPrev: () => void;
  onReplace: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
  onToggleReplace: () => void;
};

export function FindReplaceBar({
  open,
  replaceOpen,
  query,
  replacement,
  matchCase,
  wholeWord,
  current,
  total,
  onQueryChange,
  onReplacementChange,
  onMatchCaseChange,
  onWholeWordChange,
  onNext,
  onPrev,
  onReplace,
  onReplaceAll,
  onClose,
  onToggleReplace,
}: FindReplaceBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  if (!open) return null;

  return (
    <div
      data-preserve-editor-focus
      data-allow-editor-blur
      className="pointer-events-auto sticky top-16 z-[70] mx-auto mt-3 w-[min(100%-2rem,34rem)] rounded-3xl border border-white/50 bg-white/80 p-2 shadow-sm shadow-black/5 backdrop-blur-md"
    >
      <div className="flex items-center gap-1.5">
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (event.shiftKey) onPrev();
              else onNext();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              onClose();
            }
          }}
          placeholder="Localizar"
          aria-label="Localizar"
          className="h-9 min-w-0 flex-1 rounded-2xl border border-white/60 bg-white/70 px-3 text-sm text-ink outline-none placeholder:text-ink/35"
        />
        <span className="shrink-0 px-1 text-[11px] tabular-nums text-ink/50">
          {query.trim() ? `${total === 0 ? 0 : current + 1} / ${total}` : ""}
        </span>
        <IconButton label={`Anterior · ${shortcutHint("Shift-F3")}`} onClick={onPrev}>
          <ChevronUp className="size-4" />
        </IconButton>
        <IconButton label={`Próximo · ${shortcutHint("F3")}`} onClick={onNext}>
          <ChevronDown className="size-4" />
        </IconButton>
        <button
          type="button"
          onClick={onToggleReplace}
          className={cn(
            "rounded-2xl px-2.5 py-1.5 text-xs font-medium transition",
            replaceOpen ? "bg-ink text-paper" : "text-ink/60 hover:bg-white/80",
          )}
        >
          Substituir
        </button>
        <IconButton
          label="Fechar"
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onClose();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <X className="size-4" />
        </IconButton>
      </div>

      {replaceOpen ? (
        <div className="mt-1.5 flex items-center gap-1.5">
          <input
            value={replacement}
            onChange={(event) => onReplacementChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onReplace();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              }
            }}
            placeholder="Substituir por"
            aria-label="Substituir por"
            className="h-9 min-w-0 flex-1 rounded-2xl border border-white/60 bg-white/70 px-3 text-sm text-ink outline-none placeholder:text-ink/35"
          />
          <button
            type="button"
            onClick={onReplace}
            className="rounded-2xl px-2.5 py-1.5 text-xs font-medium text-ink/70 hover:bg-white/80"
          >
            Trocar
          </button>
          <button
            type="button"
            onClick={onReplaceAll}
            className="rounded-2xl px-2.5 py-1.5 text-xs font-medium text-ink/70 hover:bg-white/80"
          >
            Tudo
          </button>
        </div>
      ) : null}

      <div className="mt-1.5 flex flex-wrap gap-3 px-1 pb-0.5">
        <label className="flex items-center gap-1.5 text-[11px] text-ink/60">
          <input
            type="checkbox"
            checked={matchCase}
            onChange={(event) => onMatchCaseChange(event.target.checked)}
            className="size-3.5 accent-ink"
          />
          Diferenciar maiúsculas
        </label>
        <label className="flex items-center gap-1.5 text-[11px] text-ink/60">
          <input
            type="checkbox"
            checked={wholeWord}
            onChange={(event) => onWholeWordChange(event.target.checked)}
            className="size-3.5 accent-ink"
          />
          Palavra inteira
        </label>
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  onPointerDown,
  children,
}: {
  label: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onPointerDown?: (event: React.PointerEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={onPointerDown}
      onClick={onClick}
      className="inline-flex size-9 items-center justify-center rounded-2xl text-ink/70 transition hover:bg-white/80 hover:text-ink"
    >
      {children}
    </button>
  );
}

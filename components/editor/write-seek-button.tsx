"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type WriteSeekButtonProps = {
  currentPage: number;
  pageCount: number;
  onFindText: (query: string) => void;
  onGoToPage: (page: number) => void;
};

function pageNumberFrom(value: string) {
  const trimmed = value.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return null;
  return Number.parseInt(trimmed, 10);
}

export function WriteSeekButton({
  currentPage,
  pageCount,
  onFindText,
  onGoToPage,
}: WriteSeekButtonProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelId = useId();
  const pageNumber = pageNumberFrom(query);

  useLayoutEffect(() => {
    const root = document.querySelector("[data-editor-scroll]");
    const anchor = rootRef.current;
    if (!(root instanceof HTMLElement) || !anchor) return;

    function place() {
      if (!(root instanceof HTMLElement) || !anchor) return;
      const rect = root.getBoundingClientRect();
      anchor.style.left = `${rect.left + 16}px`;
      anchor.style.bottom = `${Math.max(12, window.innerHeight - rect.bottom + 12)}px`;
    }

    place();
    const observer = new ResizeObserver(place);
    observer.observe(root);
    if (root.parentElement) observer.observe(root.parentElement);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [open]);

  function close(event?: { preventDefault: () => void; stopPropagation: () => void }) {
    event?.preventDefault();
    event?.stopPropagation();
    setOpen(false);
  }

  function findText() {
    const trimmed = query.trim();
    if (!trimmed) return;
    onFindText(trimmed);
    setOpen(false);
  }

  function goToEnteredPage() {
    if (pageNumber == null) return;
    onGoToPage(pageNumber);
    setOpen(false);
  }

  return (
    <div
      ref={rootRef}
      className="fixed z-[80] w-fit"
      data-preserve-editor-focus
      data-allow-editor-blur
    >
      {open ? (
        <form
          id={panelId}
          className="absolute bottom-full left-0 z-10 mb-2 w-[min(20rem,calc(100vw-2rem))] rounded-3xl border border-white/50 bg-white/90 p-3 shadow-lg shadow-black/10 backdrop-blur-md"
          onSubmit={(event) => {
            event.preventDefault();
            if (pageNumber != null) goToEnteredPage();
            else findText();
          }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">Buscar</p>
            <button
              type="button"
              aria-label="Fechar busca"
              onPointerDown={(event) => close(event)}
              className="inline-flex size-8 items-center justify-center rounded-xl text-ink/60 transition hover:bg-white hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Texto ou número da página"
            aria-label="Texto ou número da página"
            autoComplete="off"
            className="h-10 w-full rounded-2xl border border-ink/10 bg-white px-3 text-sm text-ink outline-none placeholder:text-ink/35"
          />
          <p className="mt-2 px-1 text-[11px] leading-relaxed text-ink/50">
            Página {currentPage} de {pageCount}. Um número leva à página; o restante localiza no
            capítulo.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pageNumber != null ? (
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-2xl bg-ink px-3 text-xs font-medium text-paper transition hover:opacity-90"
              >
                Ir para a página {pageNumber}
              </button>
            ) : (
              <button
                type="submit"
                disabled={!query.trim()}
                className="inline-flex h-9 items-center rounded-2xl bg-ink px-3 text-xs font-medium text-paper transition hover:opacity-90 disabled:opacity-40"
              >
                Localizar
              </button>
            )}
            {pageNumber != null ? (
              <button
                type="button"
                onClick={findText}
                className="inline-flex h-9 items-center rounded-2xl px-3 text-xs font-medium text-ink/70 transition hover:bg-ink/5"
              >
                Localizar no texto
              </button>
            ) : null}
          </div>
        </form>
      ) : null}
      <button
        type="button"
        aria-label={open ? "Fechar busca" : "Buscar texto ou página"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className={cn(
          "inline-flex size-10 items-center justify-center rounded-2xl border border-white/60 bg-white/90 text-ink/80 shadow-lg shadow-black/10 backdrop-blur-md transition hover:bg-white hover:text-ink",
          open && "bg-ink text-paper hover:bg-ink hover:text-paper",
        )}
      >
        <Search className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}

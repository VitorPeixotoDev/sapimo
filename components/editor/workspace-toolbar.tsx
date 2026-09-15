"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Edit3, FileText, Flame, Menu, Settings, X } from "lucide-react";
import {
  useWorkspace,
  type WorkspaceMode,
} from "@/components/editor/workspace-provider";
import { cn } from "@/lib/utils";

const CHIPS: {
  id: WorkspaceMode;
  label: string;
  icon: typeof Edit3;
}[] = [
  { id: "write", label: "Escrever", icon: Edit3 },
  { id: "offensive", label: "Ofensiva", icon: Flame },
  { id: "publisher", label: "Padrão Editora", icon: FileText },
  { id: "book", label: "Modo Livro", icon: BookOpen },
  { id: "settings", label: "Estilo", icon: Settings },
];

function ModeButtons({
  orientation,
  onSelect,
}: {
  orientation: "row" | "col";
  onSelect?: () => void;
}) {
  const { mode, setMode } = useWorkspace();

  return (
    <div
      role="toolbar"
      aria-label="Modos do editor"
      className={cn(
        "flex gap-1.5 rounded-3xl border border-white/50 bg-white/50 p-1.5 shadow-sm shadow-black/5 backdrop-blur-md",
        orientation === "row" ? "flex-wrap justify-center" : "flex-col",
      )}
    >
      {CHIPS.map(({ id, label, icon: Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => {
              setMode(id);
              onSelect?.();
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium transition",
              orientation === "col" && "w-full justify-start",
              active
                ? "bg-ink text-paper shadow-lg shadow-black/10"
                : "text-ink/70 hover:bg-white/70",
            )}
          >
            <Icon className="size-4" strokeWidth={1.6} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function WorkspaceToolbar() {
  const barRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const scrollRoot = bar.closest("[data-editor-scroll]");
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        setToolbarVisible(visible);
        if (visible) setMenuOpen(false);
      },
      {
        root: scrollRoot instanceof Element ? scrollRoot : null,
        threshold: 0,
        rootMargin: "-8px 0px 0px 0px",
      },
    );
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target)) return;
      setMenuOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <>
      <div
        className="pointer-events-none sticky top-4 z-30 h-0"
        data-preserve-editor-focus
      >
        {toolbarVisible ? null : (
          <div ref={menuRef} className="pointer-events-auto ml-3 flex items-start gap-2">
            <button
              type="button"
              aria-label={menuOpen ? "Fechar modos do editor" : "Abrir modos do editor"}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/80 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-ink"
            >
              {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
            <div
              id={menuId}
              className={cn(
                "origin-left transition-all duration-200",
                menuOpen
                  ? "translate-x-0 scale-100 opacity-100"
                  : "pointer-events-none -translate-x-2 scale-95 opacity-0",
              )}
            >
              <ModeButtons orientation="col" onSelect={() => setMenuOpen(false)} />
            </div>
          </div>
        )}
      </div>

      <div
        ref={barRef}
        className="flex justify-center px-4 pt-6 pb-2"
        data-preserve-editor-focus
        aria-hidden={!toolbarVisible}
        inert={!toolbarVisible ? true : undefined}
      >
        <ModeButtons orientation="row" />
      </div>
    </>
  );
}

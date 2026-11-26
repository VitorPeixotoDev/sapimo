"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Edit3, FileText, Library, Menu, MessageSquareText, Settings, X } from "lucide-react";
import { useManuscript } from "@/components/editor/manuscript-provider";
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
  { id: "offensive", label: "Devolutivas", icon: MessageSquareText },
  { id: "publisher", label: "Padrão Editora", icon: FileText },
  { id: "settings", label: "Estilo", icon: Settings },
];

function StyleModeButton({
  active,
  icon: Icon,
  label,
  stretch,
  onClick,
}: {
  active: boolean;
  icon: typeof Edit3;
  label: string;
  stretch: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium transition",
        stretch && "w-full justify-start",
        active
          ? "bg-ink text-paper shadow-lg shadow-black/10"
          : "text-ink/70 hover:bg-white/70",
      )}
    >
      <Icon className="size-4" strokeWidth={1.6} />
      {label}
    </button>
  );
}

function ModeButtons({
  orientation,
  onSelect,
}: {
  orientation: "row" | "col";
  onSelect?: () => void;
}) {
  const { mode, setMode } = useWorkspace();
  const { tastingPick, toggleTastingPick, closeTastingPick } = useManuscript();
  const writingModes = CHIPS.filter((chip) => chip.id !== "settings");
  const styleMode = CHIPS.find((chip) => chip.id === "settings");

  function chooseMode(next: WorkspaceMode) {
    if (next !== "write" && tastingPick) closeTastingPick();
    setMode(next);
    onSelect?.();
  }

  return (
    <div
      role="toolbar"
      aria-label="Modos do editor"
      className={cn(
        "flex gap-1.5 rounded-3xl border border-white/50 bg-white/50 p-1.5 shadow-sm shadow-black/5 backdrop-blur-md",
        orientation === "row" ? "flex-wrap justify-center" : "flex-col",
      )}
    >
      {writingModes.map(({ id, label, icon: Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => chooseMode(id)}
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
      {mode === "write" ? (
        <button
          type="button"
          aria-pressed={tastingPick}
          onClick={() => {
            toggleTastingPick();
            onSelect?.();
          }}
          className={cn(
            "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium ring-1 ring-ink/15 transition",
            orientation === "col" && "w-full justify-start",
            tastingPick
              ? "bg-ink text-paper shadow-lg shadow-black/10 ring-ink"
              : "bg-white/80 text-ink hover:bg-white",
          )}
        >
          <Library className="size-4" strokeWidth={1.6} />
          Por em degustação
        </button>
      ) : null}
      {styleMode ? (
        <StyleModeButton
          active={mode === styleMode.id}
          icon={styleMode.icon}
          label={styleMode.label}
          stretch={orientation === "col"}
          onClick={() => chooseMode(styleMode.id)}
        />
      ) : null}
    </div>
  );
}

export function WorkspaceToolbar() {
  const { mode } = useWorkspace();
  const { tastingPick, closeTastingPick } = useManuscript();
  const barRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (mode === "write" || !tastingPick) return;
    closeTastingPick();
  }, [mode, tastingPick, closeTastingPick]);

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
        className="pointer-events-none sticky top-4 z-50 h-0"
        data-preserve-editor-focus
      >
        {toolbarVisible ? null : (
          <div ref={menuRef} className="pointer-events-auto relative ml-3 w-max">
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
                "absolute top-0 left-12 origin-left transition-all duration-200",
                menuOpen
                  ? "translate-x-0 scale-100 opacity-100"
                  : "pointer-events-none invisible",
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

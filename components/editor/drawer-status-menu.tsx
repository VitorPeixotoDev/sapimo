"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DRAWER_ICONS } from "@/components/documents/drawer-icons";
import {
  DOCUMENT_STATUS_OPTIONS,
  type DocumentStatus,
} from "@/lib/documents/status";
import { cn } from "@/lib/utils";
import { updateDocumentStatus } from "@/src/actions/documents";

export function DrawerStatusMenu({
  documentId,
  initialStatus,
  onSave,
}: {
  documentId: string;
  initialStatus: DocumentStatus;
  onSave?: () => void;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function choose(next: DocumentStatus) {
    setOpen(false);
    if (next === status || pending) return;
    const previous = status;
    setStatus(next);
    setPending(true);
    try {
      const result = await updateDocumentStatus(documentId, next);
      if (!result.ok) setStatus(previous);
    } catch {
      setStatus(previous);
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={rootRef} className="relative shrink-0" data-preserve-editor-focus>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={pending}
        onClick={() => {
          onSave?.();
          setOpen((value) => !value);
        }}
        className="inline-flex h-9 items-center rounded-2xl bg-ink px-3 text-xs font-medium text-paper shadow-sm shadow-black/5 transition hover:bg-ink/90 disabled:opacity-60"
      >
        Salvar
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Mover de Gaveta"
          className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-white/60 bg-white/95 p-1.5 shadow-lg shadow-black/10 backdrop-blur-md"
        >
          {DOCUMENT_STATUS_OPTIONS.map((option) => {
            const selected = option.id === status;
            const Icon = DRAWER_ICONS[option.id];
            return (
              <li key={option.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => void choose(option.id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-ink transition hover:bg-ink/5",
                    selected && "bg-ink/5 font-medium",
                  )}
                >
                  <Icon className="size-4 shrink-0 text-ink/70" strokeWidth={1.5} />
                  <span>{option.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

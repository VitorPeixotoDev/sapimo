"use client";

import { useState, useSyncExternalStore } from "react";
import { StickyNote, Trash2, X } from "lucide-react";
import { AnnotationColorPills } from "@/components/editor/annotation-color-pills";
import {
  ANNOTATION_NOTE_MAX_LENGTH,
  annotationColor,
  type AnnotationColorId,
  type AnnotationRecord,
} from "@/lib/editor/annotation";
import type { AnnotationStore } from "@/lib/editor/annotation-store";
import { cn } from "@/lib/utils";

export type AnnotationsApi = {
  items: AnnotationRecord[];
  updateNote: (id: string, note: string) => void;
  updateColor: (id: string, color: AnnotationColorId) => void;
  remove: (id: string) => void;
  focus: (id: string) => void;
};

type AnnotationSidebarProps = {
  open: boolean;
  onClose: () => void;
  store: AnnotationStore;
};

export function AnnotationSidebar({ open, onClose, store }: AnnotationSidebarProps) {
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const items = snapshot.items;
  const api: AnnotationsApi | null = snapshot.actions
    ? { ...snapshot.actions, items }
    : null;

  if (!open) return null;

  return (
    <aside
      data-preserve-editor-focus
      aria-label="Anotações"
      className="border-border bg-sidebar text-sidebar-foreground flex h-full w-80 shrink-0 flex-col border-l"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <StickyNote className="size-4 text-muted-foreground" strokeWidth={1.7} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium tracking-tight">Anotações</h2>
          <p className="text-[11px] text-muted-foreground">
            {items.length === 1 ? "1 marcação neste capítulo" : `${items.length} marcações neste capítulo`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Fechar anotações"
          onClick={onClose}
          className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-sidebar-accent hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center">
            <p className="text-sm font-medium">Nenhuma anotação ainda</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Selecione um trecho, toque em criar anotação no menu de formatação e escolha uma cor.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={`${item.id}:${item.updatedAt}`}>
                <AnnotationCard item={item} api={api} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

function AnnotationCard({
  item,
  api,
}: {
  item: AnnotationRecord;
  api: AnnotationsApi | null;
}) {
  const [draft, setDraft] = useState(item.note);
  const color = annotationColor(item.color);

  function commitNote() {
    const next = draft.trim();
    if (next === item.note.trim()) return;
    api?.updateNote(item.id, next);
  }

  return (
    <article
      className="rounded-2xl border border-border bg-background/80 p-3 shadow-sm"
      style={{ borderLeftWidth: 4, borderLeftColor: color.swatch }}
    >
      <button
        type="button"
        onClick={() => api?.focus(item.id)}
        className="w-full text-left"
      >
        <p className="line-clamp-4 text-[13px] leading-relaxed text-foreground/80 italic">
          “{item.quote.trim() || "Trecho marcado"}”
        </p>
      </button>

      <div className="mt-3 flex items-center justify-between gap-2">
        <AnnotationColorPills
          size="sm"
          value={item.color}
          onSelect={(next) => api?.updateColor(item.id, next)}
        />
        <button
          type="button"
          aria-label="Excluir anotação"
          onClick={() => api?.remove(item.id)}
          className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-rose-50 hover:text-rose-700"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>

      <label className="mt-3 block">
        <span className="sr-only">Nota da marcação</span>
        <textarea
          value={draft}
          maxLength={ANNOTATION_NOTE_MAX_LENGTH}
          placeholder="Escreva uma anotação…"
          data-allow-editor-blur
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitNote}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setDraft(item.note);
              event.currentTarget.blur();
            }
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              commitNote();
              event.currentTarget.blur();
            }
          }}
          rows={3}
          className={cn(
            "w-full resize-y rounded-xl border border-border bg-transparent px-2.5 py-2 text-sm leading-relaxed outline-none",
            "placeholder:text-muted-foreground/70 focus:border-foreground/20 focus:ring-2 focus:ring-foreground/10",
          )}
        />
      </label>

      {item.createdAt ? (
        <p className="mt-1.5 text-[10px] tracking-wide text-muted-foreground uppercase">
          {formatAnnotationDate(item.createdAt)}
        </p>
      ) : null}
    </article>
  );
}

function formatAnnotationDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

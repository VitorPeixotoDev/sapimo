"use client";

import { useEffect, useRef } from "react";
import { ChevronDown, FileText, Plus, Trash2 } from "lucide-react";
import { CARD_ACTIONS } from "@/components/plot/plot-act-sidebar";
import { PlotEditableTitle } from "@/components/plot/plot-editable-title";
import {
  MAX_FREE_STORY_CONTEXT,
  PLOT_CARD_LABELS,
  type PlotCardKind,
  type PlotFreeStory,
} from "@/lib/plot/types";
import { cn } from "@/lib/utils";

export function PlotFreeStories({
  stories,
  titles,
  selectedId,
  openIds,
  onSelect,
  onToggle,
  onRename,
  onContextChange,
  onAddCard,
  onRequestDelete,
}: {
  stories: PlotFreeStory[];
  titles: Record<string, string>;
  selectedId: string | null;
  openIds: Set<string>;
  onSelect: (storyId: string) => void;
  onToggle: (storyId: string) => void;
  onRename: (storyId: string, title: string) => void;
  onContextChange: (storyId: string, context: string) => void;
  onAddCard: (storyId: string, kind: PlotCardKind) => void;
  onRequestDelete: (storyId: string, title: string) => void;
}) {
  const selectedRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedId) return;
    rootRef.current?.scrollIntoView({ block: "start" });
  }, [selectedId, stories.length]);

  if (stories.length === 0) return null;

  return (
    <div ref={rootRef} className="flex flex-col gap-3">
      <div>
        <h2 className="text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
          Fora dos atos
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-ink/65">
          Uma trama livre nasce sem ato. Os cartões e o quadro continuam os
          mesmos.
        </p>
      </div>

      {stories.map((story) => {
        const title = titles[story.id]?.trim() || "Trama livre";
        const open = openIds.has(story.id);
        const selected = selectedId === story.id;
        const optionsId = `${story.id}-free-options`;

        return (
          <article
            key={story.id}
            ref={selected ? selectedRef : undefined}
            className={cn(
              "rounded-3xl border shadow-sm shadow-black/5 backdrop-blur-md transition",
              selected
                ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                : "border-white/50 bg-white/50",
            )}
          >
            <div className="flex items-center gap-2 p-3">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={optionsId}
                aria-label={open ? `Recolher ${title}` : `Abrir ${title}`}
                onClick={() => onSelect(story.id)}
                className="flex size-6 shrink-0 items-center justify-center"
              >
                <FileText className="size-3.5 text-ink/70" strokeWidth={1.6} />
              </button>
              <PlotEditableTitle
                value={titles[story.id] ?? ""}
                ariaLabel={`Título de ${title}`}
                placeholder="Trama livre"
                onActivate={() => onSelect(story.id)}
                onCommit={(nextTitle) => onRename(story.id, nextTitle)}
                className="min-w-0 flex-1 py-0.5 text-sm font-medium text-ink"
              />
              <button
                type="button"
                aria-label={`Excluir ${title}`}
                onClick={() => onRequestDelete(story.id, title)}
                className="flex size-6 shrink-0 items-center justify-center text-ink/35 transition hover:text-ink"
              >
                <Trash2 className="size-3.5" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                aria-label={
                  open ? "Recolher opções da trama livre" : "Mostrar opções da trama livre"
                }
                onClick={() => onToggle(story.id)}
                className="flex size-6 shrink-0 items-center justify-center"
              >
                <ChevronDown
                  className={cn(
                    "size-3.5 text-ink/40 transition-transform",
                    open && "rotate-180 text-ink/70",
                  )}
                  strokeWidth={1.6}
                />
              </button>
            </div>

            {open ? (
              <div
                id={optionsId}
                className="flex flex-col gap-2 border-t border-white/50 px-3 pt-3 pb-3"
              >
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.16em] text-ink/50 uppercase">
                    Contexto
                  </span>
                  <textarea
                    value={story.context}
                    maxLength={MAX_FREE_STORY_CONTEXT}
                    rows={4}
                    required
                    aria-required="true"
                    placeholder="Descreva o que esta trama precisa sustentar…"
                    onChange={(event) =>
                      onContextChange(story.id, event.target.value)
                    }
                    className="w-full resize-none rounded-2xl border border-white/60 bg-white/80 px-3 py-2 text-sm leading-relaxed text-ink outline-none placeholder:text-ink/35"
                  />
                  <span className="text-[11px] leading-relaxed text-ink/45">
                    Obrigatório para o briefing.
                  </span>
                </label>

                {CARD_ACTIONS.map(({ kind, icon: Icon, className }) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onAddCard(story.id, kind)}
                    className={cn(
                      "inline-flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-3 py-2 text-left text-sm font-medium shadow-sm shadow-black/5 transition",
                      className,
                    )}
                  >
                    <Icon className="size-4" strokeWidth={1.6} />
                    Novo {PLOT_CARD_LABELS[kind]}
                  </button>
                ))}
              </div>
            ) : null}
          </article>
        );
      })}

    </div>
  );
}

export function CreateFreeStoryButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/50 bg-white/70 px-4 text-sm font-medium text-ink shadow-sm shadow-black/5 transition hover:bg-white",
        className,
      )}
    >
      <Plus className="size-4" strokeWidth={1.6} />
      Criar Trama Livre
    </button>
  );
}

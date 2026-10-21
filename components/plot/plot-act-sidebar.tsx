"use client";

import {
  ChevronDown,
  Clapperboard,
  FileText,
  MapPin,
  Plus,
  UserRound,
} from "lucide-react";
import { PlotChapterHintButton } from "@/components/plot/plot-chapter-hint-button";
import { PlotEditableTitle } from "@/components/plot/plot-editable-title";
import type { PlotActDefinition } from "@/lib/plot/lanes";
import {
  MAX_FREE_STORY_CONTEXT,
  PLOT_CARD_LABELS,
  type PlotCardKind,
} from "@/lib/plot/types";
import { cn } from "@/lib/utils";

export const CARD_ACTIONS: {
  kind: PlotCardKind;
  icon: typeof UserRound;
  className: string;
}[] = [
  {
    kind: "Personagem",
    icon: UserRound,
    className: "text-[#4a6fa5] hover:bg-[#4a6fa5]/8",
  },
  {
    kind: "Cena",
    icon: Clapperboard,
    className: "text-[#c4843c] hover:bg-[#c4843c]/8",
  },
  {
    kind: "Cenario",
    icon: MapPin,
    className: "text-[#3f7a63] hover:bg-[#3f7a63]/8",
  },
];

export function PlotActSidebar({
  acts,
  selectedLaneId,
  selectedChapterId,
  openLaneIds,
  openChapterIds,
  onToggleAct,
  onSelectChapter,
  onToggleChapter,
  onRenameChapter,
  onAddChapter,
  onAddCard,
  contexts,
  onContextChange,
}: {
  acts: PlotActDefinition[];
  selectedLaneId: string | null;
  selectedChapterId: string | null;
  openLaneIds: Set<string>;
  openChapterIds: Set<string>;
  onToggleAct: (laneId: string) => void;
  onSelectChapter: (laneId: string, chapterId: string) => void;
  onToggleChapter: (laneId: string, chapterId: string) => void;
  onRenameChapter: (chapterId: string, title: string) => void;
  onAddChapter: (laneId: string) => void;
  onAddCard: (laneId: string, chapterId: string, kind: PlotCardKind) => void;
  contexts: Record<string, string>;
  onContextChange: (chapterId: string, context: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {acts.map((act) => {
        const open = openLaneIds.has(act.id);
        const selected = selectedLaneId === act.id;
        const panelId = `${act.id}-chapters`;

        return (
          <article
            key={act.id}
            className={cn(
              "shrink-0 rounded-3xl border shadow-sm shadow-black/5 backdrop-blur-md transition",
              selected
                ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                : "border-white/50 bg-white/50 hover:bg-white/70",
            )}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => onToggleAct(act.id)}
              className="flex w-full cursor-pointer items-center gap-3 p-4 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                  {act.kicker}
                </span>
                <span className="mt-1 block truncate text-base font-medium tracking-tight text-ink">
                  {act.title}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-ink/50 transition-transform",
                  open && "rotate-180 text-ink/80",
                )}
                strokeWidth={1.6}
              />
            </button>

            {open ? (
              <div
                id={panelId}
                className="flex flex-col gap-1.5 border-t border-white/50 px-3 pt-2 pb-3"
              >
                {act.chapters.map((chapter) => {
                  const chapterOpen = openChapterIds.has(chapter.id);
                  const chapterSelected = selectedChapterId === chapter.id;
                  const optionsId = `${chapter.id}-options`;

                  return (
                    <div key={chapter.id} className="rounded-2xl bg-white/60">
                      <div
                        className={cn(
                          "flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-sm",
                          chapterSelected
                            ? "font-medium text-ink"
                            : "text-ink/70",
                        )}
                      >
                        <button
                          type="button"
                          aria-expanded={chapterOpen}
                          aria-controls={optionsId}
                          aria-label={
                            chapter.title.trim()
                              ? `Abrir ${chapter.title}`
                              : "Abrir capítulo sem nome"
                          }
                          onClick={() => onSelectChapter(act.id, chapter.id)}
                          className="flex size-6 shrink-0 items-center justify-center"
                        >
                          <FileText
                            className="size-3.5 opacity-70"
                            strokeWidth={1.6}
                          />
                        </button>
                        <PlotEditableTitle
                          value={chapter.title}
                          ariaLabel={
                            chapter.title.trim()
                              ? `Título de ${chapter.title}`
                              : "Título do capítulo"
                          }
                          onActivate={() =>
                            onSelectChapter(act.id, chapter.id)
                          }
                          onCommit={(title) =>
                            onRenameChapter(chapter.id, title)
                          }
                          className="min-w-0 flex-1 py-0.5 text-sm"
                        />
                        {chapter.hint ? (
                          <PlotChapterHintButton
                            hint={chapter.hint}
                            label={chapter.title.trim() || "capítulo sem nome"}
                          />
                        ) : null}
                        <button
                          type="button"
                          aria-label={
                            chapterOpen
                              ? "Recolher opções do capítulo"
                              : "Mostrar opções do capítulo"
                          }
                          onClick={() => onToggleChapter(act.id, chapter.id)}
                          className="flex size-6 shrink-0 items-center justify-center"
                        >
                          <ChevronDown
                            className={cn(
                              "size-3.5 text-ink/40 transition-transform",
                              chapterOpen && "rotate-180 text-ink/70",
                            )}
                            strokeWidth={1.6}
                          />
                        </button>
                      </div>

                      {chapterOpen ? (
                        <div
                          id={optionsId}
                          className="flex flex-col gap-1.5 px-2 pb-2"
                        >
                          <label className="flex flex-col gap-1.5">
                            <span className="text-[11px] font-medium tracking-[0.16em] text-ink/50 uppercase">
                              Contexto
                            </span>
                            <textarea
                              value={contexts[chapter.id] ?? ""}
                              maxLength={MAX_FREE_STORY_CONTEXT}
                              rows={4}
                              required
                              aria-required="true"
                              placeholder="Descreva o que esta etapa sustenta neste ato…"
                              onChange={(event) =>
                                onContextChange(chapter.id, event.target.value)
                              }
                              className="w-full resize-none rounded-2xl border border-white/60 bg-white/80 px-3 py-2 text-sm leading-relaxed text-ink outline-none placeholder:text-ink/35"
                            />
                            <span className="text-[11px] leading-relaxed text-ink/45">
                              Obrigatório para o briefing. Vale só para este ato.
                            </span>
                          </label>
                          {CARD_ACTIONS.map(
                            ({ kind, icon: Icon, className }) => (
                              <button
                                key={kind}
                                type="button"
                                onClick={() =>
                                  onAddCard(act.id, chapter.id, kind)
                                }
                                className={cn(
                                  "inline-flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-3 py-2 text-left text-sm font-medium shadow-sm shadow-black/5 transition",
                                  className,
                                )}
                              >
                                <Icon className="size-4" strokeWidth={1.6} />
                                Novo {PLOT_CARD_LABELS[kind]}
                              </button>
                            ),
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => onAddChapter(act.id)}
                  className="mt-0.5 inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm text-ink/55 transition hover:bg-white/70 hover:text-ink"
                >
                  <Plus className="size-3.5" strokeWidth={1.6} />
                  Novo capítulo
                </button>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

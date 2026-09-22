"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronRight, X } from "lucide-react";
import { DailyGoalEditor } from "@/components/writing/daily-goal-editor";
import { db, USER_PREFERENCES_ID } from "@/lib/db";
import {
  DEFAULT_EDITOR_PREFERENCES,
  normalizeEditorPreferences,
} from "@/lib/editor-preferences";
import { cn } from "@/lib/utils";
import {
  ACTIVITY_LEVELS,
  activityCaption,
  activityLevel,
  buildHeatmap,
  buildRecentDays,
  formatWordCount,
  WEEKDAY_SHORT,
  type HeatmapDay,
} from "@/lib/writing-activity";

const LEVEL_CLASS = [
  "bg-ink/10",
  "bg-ink/25",
  "bg-ink/40",
  "bg-ink/60",
  "bg-ink/80",
  "bg-ink",
] as const;

export function WritingActivityMobile({
  records,
}: {
  records: { date: string; words: number }[];
}) {
  const { wordsByDate, goal } = useWordsByDate(records);
  const days = buildRecentDays(7);
  const [open, setOpen] = useState(false);
  const total = days.reduce(
    (sum, day) => sum + (wordsByDate.get(day.key) ?? 0),
    0,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Palavras por dia nos últimos sete dias. Toque para ver o ano."
        className="w-full rounded-3xl border border-white/50 bg-white/50 p-4 text-left shadow-sm shadow-black/5 backdrop-blur-md transition active:bg-white/70"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="block text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Ritmo
            </span>
            <span className="mt-1.5 block text-lg font-medium tracking-tight text-ink">
              Palavras por dia
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 pt-1 text-xs font-medium text-ink/55">
            Ver o ano
            <ChevronRight className="size-3.5" strokeWidth={1.7} />
          </span>
        </span>
        <span className="mt-1 block text-sm leading-relaxed text-ink/65">
          {total === 0
            ? "Nenhuma palavra nos últimos sete dias."
            : total === 1
              ? "1 palavra nos últimos sete dias."
              : `${formatWordCount(total)} palavras nos últimos sete dias.`}
        </span>
        <span className="mt-4 grid grid-cols-7 gap-1.5">
          {days.map((day) => {
            const words = wordsByDate.get(day.key) ?? 0;
            const level = activityLevel(words, goal);
            return (
              <span key={day.key} className="flex min-w-0 flex-col items-center gap-1.5">
                <span className="text-[10px] leading-none text-ink/45">
                  {WEEKDAY_SHORT[day.weekday]}
                </span>
                <span
                  className={cn(
                    "aspect-square w-full rounded-lg",
                    LEVEL_CLASS[level],
                    day.isToday && "ring-1 ring-ink ring-offset-2 ring-offset-white",
                  )}
                />
                <span className="max-w-full truncate text-[10px] leading-none text-ink/55 tabular-nums">
                  {words > 0 ? formatWordCount(words) : "–"}
                </span>
              </span>
            );
          })}
        </span>
      </button>
      {open ? (
        <YearHeatmapSheet
          wordsByDate={wordsByDate}
          goal={goal}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function YearHeatmapSheet({
  wordsByDate,
  goal,
  onClose,
}: {
  wordsByDate: Map<string, number>;
  goal: number | null;
  onClose: () => void;
}) {
  const titleId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const todayRef = useRef<HTMLButtonElement>(null);
  const { weeks, months, todayKey } = buildHeatmap();
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const selected = weeks.flat().find((day) => day.key === selectedKey);
  const selectedWords = selected ? (wordsByDate.get(selected.key) ?? 0) : 0;
  const caption = selected
    ? activityCaption(selectedWords, selected.date)
    : "Escolha um dia";

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const node = todayRef.current;
      const scroller = scrollerRef.current;
      if (!node || !scroller) return;
      const nodeBox = node.getBoundingClientRect();
      const scrollerBox = scroller.getBoundingClientRect();
      scroller.scrollTop +=
        nodeBox.top - scrollerBox.top - scroller.clientHeight / 2 + nodeBox.height / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-ink/25 backdrop-blur-sm md:hidden">
      <button
        type="button"
        aria-label="Fechar atividade"
        className="h-14 shrink-0"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex min-h-0 flex-1 flex-col rounded-t-3xl border border-white/50 bg-white/90 shadow-xl shadow-black/10 backdrop-blur-lg"
      >
        <div className="flex items-start gap-3 px-4 pt-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Ritmo
            </p>
            <h2
              id={titleId}
              className="mt-1.5 text-lg font-medium tracking-tight text-ink"
            >
              Palavras por dia
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">
              Cada linha é uma semana, de domingo a sábado. A cor sobe quando
              você atinge a meta e a cada vez que ela dobra, até cinco vezes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5"
          >
            <X className="size-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="px-4 pt-4">
          <DailyGoalEditor />
        </div>

        <p className="mx-4 mt-4 rounded-2xl bg-ink px-3 py-2 text-sm text-paper">
          {caption}
        </p>

        <div
          ref={scrollerRef}
          className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4"
        >
          <div className="sticky top-0 z-10 grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] gap-1 bg-white/90 py-2 backdrop-blur-md">
            <span />
            {WEEKDAY_SHORT.map((label) => (
              <span
                key={label}
                className="text-center text-[10px] leading-none text-ink/45"
              >
                {label}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] gap-1 pb-2">
            {weeks.map((week, weekIndex) => (
              <WeekRow
                key={week[0]?.key ?? weekIndex}
                week={week}
                label={months.find((month) => month.weekIndex === weekIndex)?.label}
                wordsByDate={wordsByDate}
                goal={goal}
                selectedKey={selectedKey}
                todayRef={todayRef}
                onSelect={setSelectedKey}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-[10px] text-ink/50">
          <span>Menos</span>
          {LEVEL_CLASS.map((className, level) => (
            <span
              key={className}
              title={`Nível ${level} de ${ACTIVITY_LEVELS}`}
              className={cn("size-2.5 rounded-[3px]", className)}
            />
          ))}
          <span>Mais</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function WeekRow({
  week,
  label,
  wordsByDate,
  goal,
  selectedKey,
  todayRef,
  onSelect,
}: {
  week: HeatmapDay[];
  label?: string;
  wordsByDate: Map<string, number>;
  goal: number | null;
  selectedKey: string;
  todayRef: RefObject<HTMLButtonElement | null>;
  onSelect: (key: string) => void;
}) {
  return (
    <>
      <span className="flex items-center text-[10px] leading-none text-ink/45 capitalize">
        {label ?? ""}
      </span>
      {week.map((day) => {
        const words = wordsByDate.get(day.key) ?? 0;
        const level = day.inFuture ? 0 : activityLevel(words, goal);
        const selected = day.key === selectedKey;
        return (
          <button
            key={day.key}
            ref={day.isToday ? todayRef : undefined}
            type="button"
            disabled={day.inFuture}
            aria-current={day.isToday ? "date" : undefined}
            aria-pressed={selected}
            aria-label={day.inFuture ? "Dia ainda não chegou" : activityCaption(words, day.date)}
            onClick={() => onSelect(day.key)}
            className={cn(
              "aspect-square w-full rounded-[4px] transition",
              LEVEL_CLASS[level],
              day.inFuture && "cursor-default opacity-30",
              selected && !day.inFuture && "ring-2 ring-ink ring-offset-1 ring-offset-white",
              day.isToday && !selected && "ring-1 ring-ink/50",
            )}
          />
        );
      })}
    </>
  );
}

function useWordsByDate(records: { date: string; words: number }[]) {
  const storedGoal = useLiveQuery(
    () => db.userPreferences.get(USER_PREFERENCES_ID),
    [],
  );
  const localRecords = useLiveQuery(() => db.dailyWords.toArray(), []);
  const goal = storedGoal
    ? normalizeEditorPreferences(storedGoal).dailyWordGoal
    : DEFAULT_EDITOR_PREFERENCES.dailyWordGoal;

  const wordsByDate = new Map<string, number>();
  for (const record of records) {
    wordsByDate.set(record.date, record.words);
  }
  for (const record of localRecords ?? []) {
    wordsByDate.set(
      record.date,
      Math.max(wordsByDate.get(record.date) ?? 0, record.words),
    );
  }

  return { wordsByDate, goal };
}

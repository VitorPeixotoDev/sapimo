"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useLiveQuery } from "dexie-react-hooks";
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

const WEEKDAY_LABELS = ["", "Seg", "", "Qua", "", "Sex", ""];

export function WritingHeatmap({
  records,
}: {
  records: { date: string; words: number }[];
}) {
  const { weeks, months } = buildHeatmap();
  const storedGoal = useLiveQuery(
    () => db.userPreferences.get(USER_PREFERENCES_ID),
    [],
  );
  const localRecords = useLiveQuery(() => db.dailyWords.toArray(), []);
  const [tip, setTip] = useState<{
    text: string;
    left: number;
    top: number;
  } | null>(null);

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

  return (
    <section
      aria-label="Atividade de escrita"
      className="rounded-3xl border border-white/50 bg-white/50 p-4 shadow-sm shadow-black/5 backdrop-blur-md sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Ritmo
          </p>
          <h2 className="mt-1.5 text-lg font-medium tracking-tight text-ink">
            Palavras por dia
          </h2>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-ink/65">
            Cada quadrado é um dia. A cor sobe quando você atinge a meta e a
            cada vez que ela dobra, até cinco vezes.
          </p>
        </div>
        <DailyGoalEditor compact />
      </div>

      <div className="mt-5 overflow-x-auto">
        <div className="inline-flex min-w-full flex-col">
            <div
              className="relative mb-1 ml-7 h-4"
              style={{ width: weeks.length * 13 }}
            >
              {months.map((month) => (
                <span
                  key={`${month.weekIndex}-${month.label}`}
                  className="absolute text-[10px] text-ink/45 capitalize"
                  style={{ left: month.weekIndex * 13 }}
                >
                  {month.label}
                </span>
              ))}
            </div>

          <div className="flex gap-1.5">
            <div className="grid w-6 shrink-0 grid-rows-7 gap-[3px] text-[10px] leading-none text-ink/45">
              {WEEKDAY_LABELS.map((label, index) => (
                <span key={index} className="flex h-2.5 items-center">
                  {label}
                </span>
              ))}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
              {weeks.flatMap((week) =>
                week.map((day) => (
                  <HeatmapCell
                    key={day.key}
                    day={day}
                    words={wordsByDate.get(day.key) ?? 0}
                    goal={goal}
                    onTip={setTip}
                  />
                )),
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 text-[10px] text-ink/50">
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

      {tip ? (
        <HeatmapTooltip text={tip.text} left={tip.left} top={tip.top} />
      ) : null}
    </section>
  );
}

function HeatmapCell({
  day,
  words,
  goal,
  onTip,
}: {
  day: HeatmapDay;
  words: number;
  goal: number | null;
  onTip: (tip: { text: string; left: number; top: number } | null) => void;
}) {
  const level = day.inFuture ? 0 : activityLevel(words, goal);
  const caption = activityCaption(words, day.date);

  function showTip(target: HTMLElement) {
    const box = target.getBoundingClientRect();
    onTip({
      text: caption,
      left: box.left + box.width / 2,
      top: box.top,
    });
  }

  return (
    <button
      type="button"
      disabled={day.inFuture}
      aria-current={day.isToday ? "date" : undefined}
      aria-label={day.inFuture ? "Dia ainda não chegou" : caption}
      onPointerEnter={(event) => {
        if (day.inFuture) return;
        showTip(event.currentTarget);
      }}
      onPointerMove={(event) => {
        if (day.inFuture) return;
        showTip(event.currentTarget);
      }}
      onFocus={(event) => {
        if (day.inFuture) return;
        showTip(event.currentTarget);
      }}
      onPointerLeave={() => onTip(null)}
      onBlur={() => onTip(null)}
      className={cn(
        "size-2.5 rounded-[3px] transition",
        LEVEL_CLASS[level],
        day.inFuture && "cursor-default opacity-30",
        !day.inFuture && "cursor-pointer hover:ring-1 hover:ring-ink/40",
        day.isToday && "ring-1 ring-ink ring-offset-1 ring-offset-paper",
      )}
    />
  );
}

function HeatmapTooltip({
  text,
  left,
  top,
}: {
  text: string;
  left: number;
  top: number;
}) {
  return createPortal(
    <div
      role="tooltip"
      style={{ left, top }}
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-xl bg-ink px-2.5 py-1.5 text-xs text-paper shadow-lg shadow-black/20"
    >
      {text}
    </div>,
    document.body,
  );
}

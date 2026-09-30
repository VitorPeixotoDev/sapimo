"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  db,
  saveUserPreferences,
  USER_PREFERENCES_ID,
} from "@/lib/db";
import {
  DEFAULT_EDITOR_PREFERENCES,
  normalizeEditorPreferences,
  parseDailyWordGoal,
} from "@/lib/editor-preferences";
import { cn } from "@/lib/utils";
import { formatWordCount, localDateKey, mergeDailyWordCounts } from "@/lib/writing-activity";

function useLocalDateKey() {
  const [dayKey, setDayKey] = useState(localDateKey);

  useEffect(() => {
    let timer = 0;

    function sync() {
      const next = localDateKey();
      setDayKey((current) => (current === next ? current : next));
    }

    function arm() {
      window.clearTimeout(timer);
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      const delay = Math.max(1_000, nextMidnight.getTime() - now.getTime());
      timer = window.setTimeout(() => {
        sync();
        arm();
      }, delay);
    }

    arm();
    function onWake() {
      if (document.visibilityState === "hidden") return;
      sync();
    }
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", sync);
    };
  }, []);

  return dayKey;
}

export function WordCountGoal({
  records,
}: {
  records: { date: string; words: number }[];
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string>();
  const [celebrating, setCelebrating] = useState(false);
  const todayWordsRef = useRef<number | null>(null);
  const dayKey = useLocalDateKey();

  const stored = useLiveQuery(
    () => db.userPreferences.get(USER_PREFERENCES_ID),
    [],
  );
  const todayRecord = useLiveQuery(() => db.dailyWords.toArray(), []);

  const goal = stored
    ? normalizeEditorPreferences(stored).dailyWordGoal
    : DEFAULT_EDITOR_PREFERENCES.dailyWordGoal;

  const count = mergeDailyWordCounts(records, todayRecord ?? []).get(dayKey) ?? 0;

  useEffect(() => {
    todayWordsRef.current = null;
  }, [dayKey]);

  useEffect(() => {
    if (todayRecord === undefined) return;
    const words = count;
    const previous = todayWordsRef.current;
    todayWordsRef.current = words;
    if (previous == null || !goal) return;
    if (previous < goal && words >= goal) {
      setCelebrating(true);
    }
  }, [count, dayKey, goal, todayRecord]);

  useEffect(() => {
    if (!open) return;

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (target && panelRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function commit() {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === "0") {
      await saveUserPreferences({ dailyWordGoal: null });
      setError(undefined);
      setOpen(false);
      return;
    }

    const parsed = parseDailyWordGoal(trimmed);
    if (!parsed) {
      setError("Informe um número inteiro de 1 a 50.000.");
      return;
    }

    await saveUserPreferences({ dailyWordGoal: parsed });
    setError(undefined);
    setOpen(false);
  }

  const countLabel = `${formatWordCount(count)} ${count === 1 ? "palavra" : "palavras"} hoje`;

  return (
    <div className="relative shrink-0" ref={panelRef}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          goal
            ? `${countLabel}. Meta diária de ${formatWordCount(goal)} palavras. Editar meta.`
            : `${countLabel}. Definir mínimo de palavras por dia.`
        }
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }
          setDraft(goal ? String(goal) : "");
          setError(undefined);
          setOpen(true);
        }}
        className={cn(
          "inline-flex h-9 max-w-[18rem] items-center gap-1.5 rounded-2xl border px-3 text-sm shadow-sm shadow-black/5 backdrop-blur-md transition",
          open
            ? "border-ink/25 bg-white/80 text-ink ring-1 ring-ink/15"
            : "border-white/50 bg-white/50 text-ink/70 hover:bg-white/70 hover:text-ink",
          celebrating && "word-goal-celebrate",
        )}
        onAnimationEnd={() => setCelebrating(false)}
      >
        <span className="tabular-nums">{countLabel}</span>
        {goal ? (
          <span className="hidden tabular-nums text-ink/40 sm:inline">
            · {formatWordCount(goal)}/dia
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="absolute top-full right-0 z-50 mt-2 w-72 rounded-3xl border border-white/50 bg-white/80 p-4 shadow-xl shadow-black/10 backdrop-blur-lg"
        >
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Meta diária
          </p>
          <h2
            id={titleId}
            className="mt-1.5 text-base font-medium tracking-tight text-ink"
          >
            Mínimo de palavras por dia
          </h2>
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={draft}
            placeholder="Ex.: 500"
            aria-label="Mínimo de palavras por dia"
            data-allow-editor-blur
            onChange={(event) => {
              setDraft(event.target.value.replace(/\D+/g, ""));
              setError(undefined);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void commit();
              }
            }}
            className="mt-3 h-11 w-full rounded-2xl border border-white/50 bg-white/50 px-3 text-sm text-ink shadow-sm shadow-black/5 outline-none placeholder:text-ink/40 focus:bg-white/70"
          />
          {error ? (
            <p className="mt-2 text-sm text-rose-600" role="alert">
              {error}
            </p>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-ink/55">
              Deixe em branco para remover a meta.
            </p>
          )}
          <button
            type="button"
            onClick={() => void commit()}
            className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
          >
            Guardar
          </button>
        </div>
      ) : null}
    </div>
  );
}

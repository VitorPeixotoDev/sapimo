"use client";

import { useId, useState } from "react";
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

export function DailyGoalEditor({
  id,
  compact = false,
}: {
  id?: string;
  compact?: boolean;
}) {
  const stored = useLiveQuery(
    () => db.userPreferences.get(USER_PREFERENCES_ID),
    [],
  );
  const goal = stored
    ? normalizeEditorPreferences(stored).dailyWordGoal
    : DEFAULT_EDITOR_PREFERENCES.dailyWordGoal;

  return <DailyGoalFields key={goal ?? "none"} id={id} compact={compact} goal={goal} />;
}

function DailyGoalFields({
  id,
  compact,
  goal,
}: {
  id?: string;
  compact: boolean;
  goal: number | null;
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [draft, setDraft] = useState(goal ? String(goal) : "");
  const [error, setError] = useState<string>();

  async function commit() {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === "0") {
      await saveUserPreferences({ dailyWordGoal: null });
      setError(undefined);
      return;
    }

    const parsed = parseDailyWordGoal(trimmed);
    if (!parsed) {
      setError("Informe um número inteiro de 1 a 50.000.");
      return;
    }

    await saveUserPreferences({ dailyWordGoal: parsed });
    setError(undefined);
  }

  return (
    <div className={cn("min-w-0", compact && "flex flex-wrap items-center gap-2")}>
      <label
        htmlFor={inputId}
        className={cn("text-ink/65", compact ? "text-xs" : "text-sm")}
      >
        Mínimo de palavras por dia
      </label>
      <input
        id={inputId}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={draft}
        placeholder="500"
        aria-invalid={error ? true : undefined}
        onChange={(event) => {
          setDraft(event.target.value.replace(/\D+/g, ""));
          setError(undefined);
        }}
        onBlur={() => {
          void commit();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        className={cn(
          "rounded-2xl border border-white/50 bg-white/50 text-sm text-ink shadow-sm shadow-black/5 outline-none placeholder:text-ink/40 focus:bg-white/70",
          compact ? "h-9 w-24 px-2.5 tabular-nums" : "mt-3 h-11 w-full px-3",
        )}
      />
      {error ? (
        <p className="w-full text-xs text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

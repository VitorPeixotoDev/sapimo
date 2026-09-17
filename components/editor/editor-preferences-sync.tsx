"use client";

import { useEffect } from "react";
import { db, USER_PREFERENCES_ID } from "@/lib/db";
import {
  normalizeEditorPreferences,
  type EditorPreferences,
} from "@/lib/editor-preferences";

export function EditorPreferencesSync({
  value,
}: {
  value: EditorPreferences;
}) {
  const {
    fontFamily,
    fontSize,
    theme,
    dailyWordGoal,
    hideSapienteIntro,
    showFormattingMarks,
  } = normalizeEditorPreferences(value);

  useEffect(() => {
    const next = normalizeEditorPreferences({
      fontFamily,
      fontSize,
      theme,
      dailyWordGoal,
      hideSapienteIntro,
      showFormattingMarks,
    });

    void (async () => {
      const existing = await db.userPreferences.get(USER_PREFERENCES_ID);
      const current = existing ? normalizeEditorPreferences(existing) : null;
      if (
        current &&
        current.fontFamily === next.fontFamily &&
        current.fontSize === next.fontSize &&
        current.theme === next.theme &&
        current.dailyWordGoal === next.dailyWordGoal &&
        current.hideSapienteIntro === next.hideSapienteIntro &&
        current.showFormattingMarks === next.showFormattingMarks
      ) {
        return;
      }

      await db.userPreferences.put({
        id: USER_PREFERENCES_ID,
        ...next,
        updatedAt: new Date(),
      });
    })();
  }, [fontFamily, fontSize, theme, dailyWordGoal, hideSapienteIntro, showFormattingMarks]);

  return null;
}

"use client";

import { useEffect } from "react";
import { db, saveUserPreferences, USER_PREFERENCES_ID } from "@/lib/db";
import {
  normalizeEditorPreferences,
  normalizeVocabulary,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import {
  clearSessionVocabulary,
  loadSessionVocabulary,
} from "@/lib/spellcheck/session-vocabulary";

function sameVocabulary(left: string[], right: string[]) {
  if (left.length !== right.length) return false;
  const known = new Set(right);
  return left.every((word) => known.has(word));
}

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
    vocabulary,
  } = normalizeEditorPreferences(value);

  const vocabularyKey = vocabulary.join("\n");

  useEffect(() => {
    const next = normalizeEditorPreferences({
      fontFamily,
      fontSize,
      theme,
      dailyWordGoal,
      hideSapienteIntro,
      showFormattingMarks,
      vocabulary: vocabularyKey ? vocabularyKey.split("\n") : [],
    });

    void (async () => {
      const existing = await db.userPreferences.get(USER_PREFERENCES_ID);
      const current = existing ? normalizeEditorPreferences(existing) : null;
      const session = [...loadSessionVocabulary()];
      const mergedVocabulary = normalizeVocabulary([
        ...next.vocabulary,
        ...(current?.vocabulary ?? []),
        ...session,
      ]);
      const merged = { ...next, vocabulary: mergedVocabulary };
      const unchanged =
        current &&
        current.fontFamily === merged.fontFamily &&
        current.fontSize === merged.fontSize &&
        current.theme === merged.theme &&
        current.dailyWordGoal === merged.dailyWordGoal &&
        current.hideSapienteIntro === merged.hideSapienteIntro &&
        current.showFormattingMarks === merged.showFormattingMarks &&
        sameVocabulary(current.vocabulary, merged.vocabulary);

      if (!unchanged) {
        await db.userPreferences.put({
          id: USER_PREFERENCES_ID,
          ...merged,
          updatedAt: new Date(),
        });
      }

      if (session.length > 0) clearSessionVocabulary();
      if (!sameVocabulary(mergedVocabulary, next.vocabulary)) {
        await saveUserPreferences({ vocabulary: mergedVocabulary });
      }
    })();
  }, [
    fontFamily,
    fontSize,
    theme,
    dailyWordGoal,
    hideSapienteIntro,
    showFormattingMarks,
    vocabularyKey,
  ]);

  return null;
}

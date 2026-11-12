import { liveQuery } from "dexie";
import { Decoration, Extension, type Editor } from "@tiptap/core";
import { db, saveUserPreferences, USER_PREFERENCES_ID } from "@/lib/db";
import {
  normalizeEditorPreferences,
  normalizeVocabulary,
} from "@/lib/editor-preferences";
import { loadIgnoredWords, saveIgnoredWords } from "@/lib/spellcheck/ignored-words";
import {
  vocabularyKey,
  vocabularyToken,
} from "@/lib/spellcheck/session-vocabulary";
import { checkWords } from "@/lib/spellcheck/spellcheck-client";
import {
  collectWordRanges,
  uniqueWords,
  wordAtCursor,
} from "@/lib/spellcheck/words";

export type SpellcheckStorage = {
  misspelled: Set<string>;
  known: Map<string, boolean>;
  ignored: Set<string>;
  vocabulary: Set<string>;
  timer: ReturnType<typeof setTimeout> | null;
  generation: number;
  vocabularyWatch: { unsubscribe: () => void } | null;
};

function lower(word: string) {
  return word.toLocaleLowerCase("pt-BR");
}

export const Spellcheck = Extension.create<Record<string, never>, SpellcheckStorage>({
  name: "spellcheck",

  addStorage() {
    return {
      misspelled: new Set(),
      known: new Map(),
      ignored: new Set(),
      vocabulary: new Set(),
      timer: null,
      generation: 0,
      vocabularyWatch: null,
    };
  },

  onCreate() {
    this.storage.ignored = loadIgnoredWords();
    const storage = this.storage;
    const editor = this.editor;
    storage.vocabularyWatch = liveQuery(() =>
      db.userPreferences.get(USER_PREFERENCES_ID),
    ).subscribe({
      next: (row) => {
        if (!isEditorLive(editor)) return;
        const words = normalizeEditorPreferences(row).vocabulary;
        const next = new Set(words);
        if (sameWords(storage.vocabulary, next)) return;
        storage.vocabulary = next;
        for (const key of next) storage.misspelled.delete(key);
        refreshSpellcheckDecorations(editor);
        scheduleSpellcheck(editor);
      },
      error: (error) => {
        console.error(error);
      },
    });
    scheduleSpellcheck(editor);
  },

  onTransaction({ transaction }) {
    if (!this.editor.isDestroyed && transaction.docChanged) {
      scheduleSpellcheck(this.editor);
    }
  },

  onDestroy() {
    this.storage.generation += 1;
    this.storage.vocabularyWatch?.unsubscribe();
    this.storage.vocabularyWatch = null;
    if (this.storage.timer) {
      clearTimeout(this.storage.timer);
      this.storage.timer = null;
    }
  },

  addDecorations() {
    return {
      update: "manual",
      create: ({ editor, state }) => {
        const storage = editor.storage.spellcheck as SpellcheckStorage | undefined;
        if (!storage || editor.isDestroyed) return [];
        const typing = wordAtCursor(state);
        const skipFrom = state.selection.empty ? typing?.from : undefined;
        const skipTo = state.selection.empty ? typing?.to : undefined;

        return collectWordRanges(state.doc).flatMap((range) => {
          if (skipFrom === range.from && skipTo === range.to) return [];
          const key = lower(range.word);
          if (!storage.misspelled.has(key)) return [];
          if (storage.ignored.has(key) || storage.vocabulary?.has(key)) return [];

          return [
            Decoration.Inline(range.from, range.to, {
              class: "spell-error",
            }),
          ];
        });
      },
    };
  },
});

export function hasSessionVocabularyWord(editor: Editor, word: string) {
  if (!isEditorLive(editor)) return false;
  const token = vocabularyToken(word);
  if (!token) return false;
  const storage = editor.storage.spellcheck as SpellcheckStorage | undefined;
  return Boolean(storage?.vocabulary?.has(vocabularyKey(token)));
}

export function addSessionVocabularyWord(editor: Editor, word: string) {
  if (!isEditorLive(editor)) return false;

  const token = vocabularyToken(word);
  const storage = editor.storage.spellcheck as SpellcheckStorage | undefined;
  if (!token || !storage) return false;

  const key = vocabularyKey(token);
  storage.vocabulary ??= new Set();
  if (!storage.vocabulary.has(key)) {
    storage.vocabulary = new Set(storage.vocabulary);
    storage.vocabulary.add(key);
  }
  storage.misspelled.delete(key);
  refreshSpellcheckDecorations(editor);
  void persistAuthorVocabulary(storage.vocabulary);
  return true;
}

export function ignoreMisspelledWord(editor: Editor, word: string) {
  if (!isEditorLive(editor)) return;

  const storage = editor.storage.spellcheck as SpellcheckStorage | undefined;
  if (!storage) return;

  storage.ignored.add(lower(word));
  storage.misspelled.delete(lower(word));
  saveIgnoredWords(storage.ignored);
  refreshSpellcheckDecorations(editor);
}

export function replaceWordRange(editor: Editor, from: number, to: number, next: string) {
  if (!isEditorLive(editor)) return;

  const marks = editor.state.doc.resolve(from).marks();
  editor
    .chain()
    .focus()
    .command(({ tr, dispatch }) => {
      tr.replaceWith(from, to, editor.schema.text(next, marks));
      dispatch?.(tr);
      return true;
    })
    .run();
}

function sameWords(current: Set<string> | undefined, next: Set<string>) {
  if (!current || current.size !== next.size) return false;
  for (const word of current) {
    if (!next.has(word)) return false;
  }
  return true;
}

async function persistAuthorVocabulary(words: Set<string>) {
  const vocabulary = normalizeVocabulary([...words]);
  await saveUserPreferences({ vocabulary });
}

function sameMisspelled(current: Set<string>, next: Set<string>) {
  if (current.size !== next.size) return false;
  for (const word of current) {
    if (!next.has(word)) return false;
  }
  return true;
}

function isEditorLive(editor: Editor) {
  return !editor.isDestroyed;
}

function refreshSpellcheckDecorations(editor: Editor) {
  if (!isEditorLive(editor)) return;
  editor.chain().updateDecorations("spellcheck").run();
}

function scheduleSpellcheck(editor: Editor) {
  if (!isEditorLive(editor)) return;

  const storage = editor.storage.spellcheck as SpellcheckStorage | undefined;
  if (!storage) return;

  if (storage.timer) clearTimeout(storage.timer);

  storage.timer = setTimeout(() => {
    if (!isEditorLive(editor)) return;
    const generation = ++storage.generation;
    void runSpellcheck(editor, generation);
  }, 450);
}

async function runSpellcheck(editor: Editor, generation: number) {
  if (!isEditorLive(editor)) return;

  const storage = editor.storage.spellcheck as SpellcheckStorage | undefined;
  if (!storage) return;

  try {
    const present = new Set<string>();
    for (const word of uniqueWords(collectWordRanges(editor.state.doc))) {
      const key = lower(word);
      if (storage.ignored.has(key) || storage.vocabulary?.has(key)) continue;
      present.add(key);
    }

    let removed = false;
    for (const key of storage.known.keys()) {
      if (present.has(key)) continue;
      storage.known.delete(key);
      removed = true;
    }

    const pending = [...present].filter((key) => !storage.known.has(key));
    if (pending.length === 0 && !removed) {
      if (storage.misspelled.size > 0) refreshSpellcheckDecorations(editor);
      return;
    }

    if (pending.length > 0) {
      const checked = await checkWords(pending);
      if (!isEditorLive(editor) || generation !== storage.generation) return;
      for (const key of pending) storage.known.set(key, checked.has(key));
    } else if (!isEditorLive(editor) || generation !== storage.generation) {
      return;
    }

    const next = new Set<string>();
    for (const [key, misspelled] of storage.known) {
      if (misspelled && present.has(key)) next.add(key);
    }
    if (sameMisspelled(storage.misspelled, next)) {
      if (next.size > 0) refreshSpellcheckDecorations(editor);
      return;
    }
    storage.misspelled = next;
    refreshSpellcheckDecorations(editor);
  } catch (error) {
    if (!isEditorLive(editor)) return;
    console.error(error);
  }
}

declare module "@tiptap/core" {
  interface Storage {
    spellcheck: SpellcheckStorage;
  }
}

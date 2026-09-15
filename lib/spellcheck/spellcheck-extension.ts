import { Decoration, Extension, type Editor } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { loadIgnoredWords, saveIgnoredWords } from "@/lib/spellcheck/ignored-words";
import { checkWords } from "@/lib/spellcheck/spellcheck-client";
import {
  collectWordRanges,
  uniqueWords,
  wordAtCursor,
  wordAtPos,
} from "@/lib/spellcheck/words";

export type SpellcheckStorage = {
  misspelled: Set<string>;
  ignored: Set<string>;
  timer: ReturnType<typeof setTimeout> | null;
  generation: number;
};

function lower(word: string) {
  return word.toLocaleLowerCase("pt-BR");
}

export const Spellcheck = Extension.create<Record<string, never>, SpellcheckStorage>({
  name: "spellcheck",

  addStorage() {
    return {
      misspelled: new Set(),
      ignored: new Set(),
      timer: null,
      generation: 0,
    };
  },

  onCreate() {
    this.storage.ignored = loadIgnoredWords();
    scheduleSpellcheck(this.editor);
  },

  onTransaction({ transaction }) {
    if (!this.editor.isDestroyed && transaction.docChanged) {
      scheduleSpellcheck(this.editor);
    }
  },

  onDestroy() {
    this.storage.generation += 1;
    if (this.storage.timer) {
      clearTimeout(this.storage.timer);
      this.storage.timer = null;
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("spellcheckSelection"),
        props: {
          handleClick: (view, pos, event) => {
            if (!(event.target instanceof Element) || !event.target.closest(".spell-error")) {
              return false;
            }

            const range = wordAtPos(view.state, pos);
            if (!range) return false;

            view.dispatch(
              view.state.tr.setSelection(
                TextSelection.create(view.state.doc, range.from, range.to),
              ),
            );
            return true;
          },
        },
      }),
    ];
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
          if (!storage.misspelled.has(lower(range.word))) return [];
          if (storage.ignored.has(lower(range.word))) return [];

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
    const words = uniqueWords(collectWordRanges(editor.state.doc)).filter(
      (word) => !storage.ignored.has(lower(word)),
    );
    const misspelled = await checkWords(words);
    if (!isEditorLive(editor) || generation !== storage.generation) return;

    storage.misspelled = misspelled;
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

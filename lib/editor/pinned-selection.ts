import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

const pinnedSelectionKey = new PluginKey<PinnedSelectionState>("pinnedSelection");

type PinnedSelectionState = {
  from: number;
  to: number;
};

const EDITOR_CHROME_SELECTOR = [
  ".editor-bubble-menu",
  "[data-preserve-editor-focus]",
  "[data-slot='tooltip-content']",
  "[data-slot='dialog-content']",
  "[data-slot='dialog-overlay']",
].join(", ");

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pinnedSelection: {
      restorePinnedSelection: () => ReturnType;
    };
  }
}

function emptyPin(): PinnedSelectionState {
  return { from: 0, to: 0 };
}

function clampPin(docSize: number, pin: PinnedSelectionState): PinnedSelectionState {
  const from = Math.max(1, Math.min(pin.from, docSize));
  const to = Math.max(from, Math.min(pin.to, docSize));
  return { from, to };
}

function eventElement(target: EventTarget | null): Element | null {
  if (target instanceof Element) return target;
  if (target instanceof Text) return target.parentElement;
  return null;
}

function isFocusableTarget(target: EventTarget | null) {
  const element = eventElement(target);
  if (!element) return false;
  return Boolean(element.closest("input, textarea, select, [data-allow-editor-blur]"));
}

export function isEditorChromeTarget(target: EventTarget | null) {
  const element = eventElement(target);
  if (!element) return false;
  if (element.closest(".tiptap, .ProseMirror")) return false;
  return Boolean(element.closest(EDITOR_CHROME_SELECTOR));
}

export function withoutPinnedSelection<Tr extends { setMeta: (key: PluginKey, value: string) => Tr }>(
  tr: Tr,
) {
  return tr.setMeta(pinnedSelectionKey, "clear");
}

function restorePin(view: EditorView, pin: PinnedSelectionState) {
  if (pin.from === pin.to) return;
  const next = clampPin(view.state.doc.content.size, pin);
  if (next.from === next.to) return;

  const { from, to } = view.state.selection;
  if (from !== next.from || to !== next.to) {
    view.dispatch(
      view.state.tr.setSelection(TextSelection.create(view.state.doc, next.from, next.to)),
    );
  }

  if (!view.hasFocus()) view.focus();
}

export const PinnedSelection = Extension.create({
  name: "pinnedSelection",

  addCommands() {
    return {
      restorePinnedSelection:
        () =>
        ({ editor }) => {
          const pin = pinnedSelectionKey.getState(editor.state);
          if (!pin || pin.from === pin.to) return false;
          restorePin(editor.view, pin);
          return true;
        },
    };
  },

  onFocus() {
    const pin = pinnedSelectionKey.getState(this.editor.state);
    if (!pin || pin.from === pin.to) return;

    const { from, to } = this.editor.state.selection;
    if (from !== to) return;

    restorePin(this.editor.view, pin);
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<PinnedSelectionState>({
        key: pinnedSelectionKey,
        state: {
          init: () => emptyPin(),
          apply(tr, value) {
            if (tr.getMeta(pinnedSelectionKey) === "clear") return emptyPin();

            const { from, to } = tr.selection;
            if (from !== to) return { from, to };

            // Delete/type-over collapse the selection on purpose. Keep the
            // pin only when chrome stole focus without changing the document.
            if (tr.docChanged) return emptyPin();

            return value;
          },
        },
        appendTransaction(transactions, _oldState, newState) {
          if (transactions.some((tr) => tr.getMeta(pinnedSelectionKey) === "clear")) {
            return null;
          }
          if (transactions.some((tr) => tr.docChanged)) return null;

          const pin = pinnedSelectionKey.getState(newState);
          if (!pin || pin.from === pin.to) return null;

          const { from, to } = newState.selection;
          if (from !== to) return null;

          const next = clampPin(newState.doc.content.size, pin);
          if (next.from === next.to) return null;

          return newState.tr.setSelection(
            TextSelection.create(newState.doc, next.from, next.to),
          );
        },
        props: {
          decorations(state) {
            const pin = pinnedSelectionKey.getState(state);
            if (!pin || pin.from === pin.to) return null;

            const next = clampPin(state.doc.content.size, pin);
            if (next.from === next.to) return null;

            return DecorationSet.create(state.doc, [
              Decoration.inline(next.from, next.to, {
                class: "editor-pinned-selection",
              }),
            ]);
          },
          handleDOMEvents: {
            dragstart(_view, event) {
              // Chrome turns the pointer into an arrow over a selection so the
              // text can be dragged. That drag swallows the click.
              event.preventDefault();
              return true;
            },
            mousedown(view, event) {
              if (event.button !== 0 || event.shiftKey) return false;
              if (isEditorChromeTarget(event.target)) return false;

              const { from, to } = view.state.selection;
              if (from === to) return false;

              const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
              if (!coords || coords.pos < from || coords.pos > to) {
                const pin = pinnedSelectionKey.getState(view.state);
                if (pin && pin.from !== pin.to) {
                  view.dispatch(view.state.tr.setMeta(pinnedSelectionKey, "clear"));
                }
                return false;
              }

              // A click on the selected words places the caret. Leaving the
              // selection in place turns the pointer into an arrow and the
              // browser treats the click as a drag.
              event.preventDefault();
              const $pos = view.state.doc.resolve(coords.pos);
              view.dispatch(
                withoutPinnedSelection(
                  view.state.tr.setSelection(TextSelection.near($pos)),
                ),
              );
              if (!view.hasFocus()) view.focus();
              return true;
            },
          },
        },
        view(view) {
          const onPointerDown = (event: PointerEvent | MouseEvent) => {
            if (isFocusableTarget(event.target)) return;

            if (isEditorChromeTarget(event.target)) {
              event.preventDefault();
              const pin = pinnedSelectionKey.getState(view.state);
              if (pin && pin.from !== pin.to) restorePin(view, pin);
              else if (!view.hasFocus()) view.focus();
              return;
            }

            if (eventElement(event.target)?.closest(".tiptap, .ProseMirror")) {
              return;
            }

            const pin = pinnedSelectionKey.getState(view.state);
            if (!pin || pin.from === pin.to) return;

            view.dispatch(
              view.state.tr
                .setSelection(TextSelection.create(view.state.doc, pin.to))
                .setMeta(pinnedSelectionKey, "clear"),
            );
          };

          const root = view.dom.ownerDocument;
          root.addEventListener("pointerdown", onPointerDown, true);
          root.addEventListener("mousedown", onPointerDown, true);

          return {
            destroy() {
              root.removeEventListener("pointerdown", onPointerDown, true);
              root.removeEventListener("mousedown", onPointerDown, true);
            },
          };
        },
      }),
    ];
  },
});

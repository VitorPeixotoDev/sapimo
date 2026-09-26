import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

const pinnedSelectionKey = new PluginKey<PinnedSelectionState>("pinnedSelection");

type PinnedSelectionState = {
  from: number;
  to: number;
  retain: boolean;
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
  return { from: 0, to: 0, retain: false };
}

function clampPin(docSize: number, pin: PinnedSelectionState): PinnedSelectionState {
  const from = Math.max(1, Math.min(pin.from, docSize));
  const to = Math.max(from, Math.min(pin.to, docSize));
  return { from, to, retain: pin.retain };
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

function isChromeField(target: EventTarget | null) {
  const element = eventElement(target);
  if (!element?.closest("input, textarea, select")) return false;
  return Boolean(element.closest(EDITOR_CHROME_SELECTOR));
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

  addProseMirrorPlugins() {
    let editorFocused = false;
    let dropOnNextCollapse = false;

    return [
      new Plugin<PinnedSelectionState>({
        key: pinnedSelectionKey,
        state: {
          init: () => emptyPin(),
          apply(tr, value) {
            const meta = tr.getMeta(pinnedSelectionKey) as string | undefined;
            if (meta === "clear") {
              dropOnNextCollapse = false;
              return emptyPin();
            }

            const { from, to } = tr.selection;

            if (meta === "retain") {
              dropOnNextCollapse = false;
              return {
                from: from !== to ? from : value.from,
                to: from !== to ? to : value.to,
                retain: true,
              };
            }

            if (from !== to) {
              dropOnNextCollapse = false;
              return { from, to, retain: false };
            }

            if (tr.docChanged) {
              dropOnNextCollapse = false;
              return emptyPin();
            }

            // The note field borrows the range. A caret caused by that focus
            // change must keep it. A click back in the text drops it.
            if (value.retain && !dropOnNextCollapse) {
              return { from: value.from, to: value.to, retain: true };
            }

            if (dropOnNextCollapse || editorFocused) {
              dropOnNextCollapse = false;
              return emptyPin();
            }

            return { from: value.from, to: value.to, retain: false };
          },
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
              // A drag of the already selected words would move them instead
              // of starting a new selection.
              event.preventDefault();
              return true;
            },
            mousedown(view, event) {
              if (event.button !== 0 || event.shiftKey || event.detail > 1) return false;

              dropOnNextCollapse = true;
              const { from, to } = view.state.selection;
              if (from === to) return false;

              const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
              if (!coords || coords.pos < from || coords.pos > to) return false;

              // Leave the event alone so the browser can drag a new range
              // from this caret. Cancelling mousedown is what froze the gesture.
              const $pos = view.state.doc.resolve(coords.pos);
              view.dispatch(
                view.state.tr
                  .setSelection(TextSelection.near($pos))
                  .setMeta(pinnedSelectionKey, "clear"),
              );
              return false;
            },
          },
        },
        view(view) {
          const onFocus = () => {
            editorFocused = true;
          };
          const onBlur = () => {
            editorFocused = false;
          };

          const onPointerDown = (event: PointerEvent) => {
            if (isChromeField(event.target)) {
              dropOnNextCollapse = false;
              const pin = pinnedSelectionKey.getState(view.state);
              const { from, to } = view.state.selection;
              if ((pin && pin.from !== pin.to) || from !== to) {
                view.dispatch(view.state.tr.setMeta(pinnedSelectionKey, "retain"));
              }
              return;
            }

            if (isFocusableTarget(event.target)) return;

            if (isEditorChromeTarget(event.target)) {
              event.preventDefault();
              const pin = pinnedSelectionKey.getState(view.state);
              if (pin && pin.from !== pin.to) restorePin(view, pin);
              else if (!view.hasFocus()) view.focus();
              return;
            }

            if (eventElement(event.target)?.closest(".tiptap, .ProseMirror")) return;

            const { from, to } = view.state.selection;
            const pin = pinnedSelectionKey.getState(view.state);
            if (from === to && (!pin || pin.from === pin.to)) return;

            const caret = from === to ? from : to;
            view.dispatch(
              view.state.tr
                .setSelection(TextSelection.create(view.state.doc, caret))
                .setMeta(pinnedSelectionKey, "clear"),
            );
          };

          view.dom.addEventListener("focus", onFocus);
          view.dom.addEventListener("blur", onBlur);
          const root = view.dom.ownerDocument;
          root.addEventListener("pointerdown", onPointerDown, true);

          return {
            destroy() {
              view.dom.removeEventListener("focus", onFocus);
              view.dom.removeEventListener("blur", onBlur);
              root.removeEventListener("pointerdown", onPointerDown, true);
            },
          };
        },
      }),
    ];
  },
});

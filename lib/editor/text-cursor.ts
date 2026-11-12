import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

const INERT = "data-text-inert";

type DomObserver = { stop: () => void; start: () => void };

function observerOf(view: EditorView) {
  return (view as EditorView & { domObserver?: DomObserver }).domObserver;
}

function disarmUneditable(view: EditorView) {
  const nodes = view.dom.querySelectorAll<HTMLElement>('[contenteditable="false"]');
  if (nodes.length === 0) return;

  const observer = observerOf(view);
  observer?.stop();
  for (const node of nodes) {
    node.setAttribute("contenteditable", "true");
    node.setAttribute(INERT, "");
    node.draggable = false;
  }
  observer?.start();
}

function isInertTarget(target: EventTarget | null) {
  const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  if (!element?.closest(`[${INERT}]`)) return false;
  return !element.closest(".structure-skeleton-action");
}

export const TextCursor = Extension.create({
  name: "textCursor",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        view(view) {
          const blockEdit = (event: Event) => {
            if (!isInertTarget(event.target)) return;
            event.preventDefault();
          };

          view.dom.addEventListener("beforeinput", blockEdit, true);
          disarmUneditable(view);

          return {
            update(current, prev) {
              if (current.state.doc === prev.doc) return;
              disarmUneditable(current);
            },
            destroy() {
              view.dom.removeEventListener("beforeinput", blockEdit, true);
            },
          };
        },
      }),
    ];
  },
});

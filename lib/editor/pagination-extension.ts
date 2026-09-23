"use client";

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { withoutPinnedSelection } from "@/lib/editor/pinned-selection";
import {
  WORD_PAGE_CLASS,
  applyWordPageChrome,
  createWordFirstPageHeader,
  createWordPaginationRoot,
  existingWordPageCount,
  firstWritableElement,
  measureWordPageCount,
  refreshWordPageMinHeight,
  syncWordPageOverlay,
  syncWordPagination,
  type WordPageChrome,
} from "@/lib/editor/word-page";

const paginationKey = new PluginKey<PaginationState>("wordPagination");
const PAGE_META = "wordPagination";

type PaginationState = {
  decorations: DecorationSet;
  pageCount: number;
};

type PaginationStorage = {
  enabled: boolean;
  pageCount: number;
  chrome: WordPageChrome;
};

const DEFAULT_CHROME: WordPageChrome = { header: "", footerMode: "number" };

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    wordPagination: {
      enableWordPages: () => ReturnType;
      disableWordPages: () => ReturnType;
      refreshWordPages: () => ReturnType;
      setPageChrome: (chrome: WordPageChrome) => ReturnType;
    };
  }

  interface Storage {
    wordPagination: PaginationStorage;
  }
}

function applyEnabled(view: EditorView, enabled: boolean) {
  const dom = view.dom;
  if (enabled) {
    dom.classList.add(WORD_PAGE_CLASS);
    dom.removeAttribute("data-word-pages-disabled");
    return;
  }

  dom.classList.remove(WORD_PAGE_CLASS);
  dom.setAttribute("data-word-pages-disabled", "");
  dom.style.minHeight = "";
}

function createDecorations(
  doc: ProseMirrorNode,
  pageCount: number,
  enabled: boolean,
  chrome: WordPageChrome,
) {
  if (!enabled) return DecorationSet.empty;

  const header = Decoration.widget(0, () => createWordFirstPageHeader(chrome.header), {
    side: -2,
    ignoreSelection: true,
    key: `word-first-header-${chrome.header}`,
  });

  const pages = Decoration.widget(
    0,
    () => {
      const root = createWordPaginationRoot();
      applyWordPageChrome(root, chrome);
      syncWordPagination(root, pageCount);
      return root;
    },
    {
      side: -1,
      ignoreSelection: true,
      key: `word-pages-${pageCount}-${chrome.footerMode}-${chrome.header}`,
    },
  );

  return DecorationSet.create(doc, [header, pages]);
}

function clickIsAboveWritableContent(view: EditorView, event: MouseEvent) {
  const first = firstWritableElement(view.dom);
  if (!(first instanceof HTMLElement)) return false;
  return event.clientY < first.getBoundingClientRect().top;
}

function writingSelectionAtStart(doc: ProseMirrorNode) {
  return TextSelection.atStart(doc);
}

const PAGE_CHROME =
  "[data-word-pagination], .word-page-break, .word-page-breaker, .word-page-gap, .word-page-header, .word-page-footer, .word-page-slot, .word-first-page-header, .word-content-probe";

function isPageChromeTarget(target: EventTarget | null) {
  if (target instanceof Element) return Boolean(target.closest(PAGE_CHROME));
  if (target instanceof Text) return Boolean(target.parentElement?.closest(PAGE_CHROME));
  return false;
}

function posBehindChrome(view: EditorView, x: number, y: number) {
  const nodes = [...view.dom.querySelectorAll<HTMLElement>(PAGE_CHROME)];
  const snapshots = nodes.map((node) => node.style.visibility);
  for (const node of nodes) node.style.visibility = "hidden";

  let coords: ReturnType<EditorView["posAtCoords"]> = null;
  try {
    coords = view.posAtCoords({ left: x, top: y });
  } finally {
    nodes.forEach((node, index) => {
      node.style.visibility = snapshots[index] ?? "";
    });
  }

  return coords;
}

function placeWritingCaret(view: EditorView, selection = writingSelectionAtStart(view.state.doc)) {
  view.dispatch(withoutPinnedSelection(view.state.tr.setSelection(selection).scrollIntoView()));
  if (!view.hasFocus()) view.focus();
}

function recount(view: EditorView, enabled: boolean, storage: PaginationStorage) {
  if (view.isDestroyed || !enabled || view.dom.offsetWidth <= 0) return;

  const wanted = measureWordPageCount(view.dom);
  const current = existingWordPageCount(view.dom) || 1;
  storage.pageCount = wanted === current ? current : wanted;
  if (wanted === current) {
    refreshWordPageMinHeight(view.dom);
    return;
  }

  view.dispatch(view.state.tr.setMeta(PAGE_META, wanted));
}

export const WordPagination = Extension.create<Record<string, never>, PaginationStorage>({
  name: "wordPagination",

  addStorage() {
    return { enabled: true, pageCount: 1, chrome: { ...DEFAULT_CHROME } };
  },

  addCommands() {
    return {
      enableWordPages:
        () =>
        ({ editor }) => {
          this.storage.enabled = true;
          if (!editor.isDestroyed) {
            applyEnabled(editor.view, true);
            editor.view.dispatch(editor.state.tr.setMeta(PAGE_META, true));
            requestAnimationFrame(() => recount(editor.view, true, this.storage));
          }
          return true;
        },
      disableWordPages:
        () =>
        ({ editor }) => {
          this.storage.enabled = false;
          this.storage.pageCount = 1;
          if (!editor.isDestroyed) {
            applyEnabled(editor.view, false);
            editor.view.dispatch(editor.state.tr.setMeta(PAGE_META, false));
          }
          return true;
        },
      refreshWordPages:
        () =>
        ({ editor }) => {
          if (editor.isDestroyed || !this.storage.enabled) return true;
          applyEnabled(editor.view, true);
          editor.view.dispatch(editor.state.tr.setMeta(PAGE_META, this.storage.pageCount));
          requestAnimationFrame(() => recount(editor.view, true, this.storage));
          return true;
        },
      setPageChrome:
        (chrome) =>
        ({ editor }) => {
          this.storage.chrome = chrome;
          if (editor.isDestroyed || !this.storage.enabled) return true;
          editor.view.dispatch(editor.state.tr.setMeta(PAGE_META, this.storage.pageCount));
          return true;
        },
    };
  },

  onCreate() {
    applyEnabled(this.editor.view, this.storage.enabled);
  },

  onDestroy() {
    applyEnabled(this.editor.view, false);
  },

  addProseMirrorPlugins() {
    const extension = this;

    return [
      new Plugin({
        key: paginationKey,
        state: {
          init: (_, state: EditorState) => ({
            decorations: createDecorations(
              state.doc,
              1,
              extension.storage.enabled,
              extension.storage.chrome,
            ),
            pageCount: 1,
          }),
          apply(tr, old, _oldState, newState) {
            const meta = tr.getMeta(PAGE_META) as number | boolean | undefined;
            const enabled = extension.storage.enabled;
            if (!enabled) {
              return { decorations: DecorationSet.empty, pageCount: 1 };
            }

            let pageCount = old.pageCount;
            if (typeof meta === "number" && meta >= 1) pageCount = meta;
            extension.storage.pageCount = pageCount;

            if (meta !== undefined) {
              return {
                decorations: createDecorations(
                  newState.doc,
                  pageCount,
                  true,
                  extension.storage.chrome,
                ),
                pageCount,
              };
            }

            if (tr.docChanged) {
              return {
                decorations: old.decorations.map(tr.mapping, newState.doc),
                pageCount,
              };
            }

            return old;
          },
        },
        props: {
          decorations(state) {
            return paginationKey.getState(state)?.decorations ?? DecorationSet.empty;
          },
          handleDOMEvents: {
            mousedown(view, event) {
              if (event.button !== 0 || !extension.storage.enabled) return false;
              const onChrome = isPageChromeTarget(event.target);
              const above = clickIsAboveWritableContent(view, event);
              if (!onChrome && !above) return false;

              event.preventDefault();
              const coords = posBehindChrome(view, event.clientX, event.clientY);
              if (!coords) {
                placeWritingCaret(view);
                return true;
              }

              placeWritingCaret(view, TextSelection.near(view.state.doc.resolve(coords.pos)));
              return true;
            },
          },
          handleClick(view, pos, event) {
            if (!extension.storage.enabled || event.button !== 0) return false;

            const target = event.target;
            if (target instanceof Element) {
              if (target.closest(".manual-page-break, .scene-break")) return false;
            }

            if (isPageChromeTarget(event.target) || clickIsAboveWritableContent(view, event)) {
              const coords = posBehindChrome(view, event.clientX, event.clientY);
              placeWritingCaret(
                view,
                coords
                  ? TextSelection.near(view.state.doc.resolve(coords.pos))
                  : writingSelectionAtStart(view.state.doc),
              );
              return true;
            }

            const $pos = view.state.doc.resolve(pos);
            if ($pos.parent.isTextblock) return false;

            placeWritingCaret(
              view,
              TextSelection.near($pos, $pos.pos > 1 ? -1 : 1),
            );
            return true;
          },
        },
        appendTransaction(_transactions, _oldState, newState) {
          if (!extension.storage.enabled) return null;
          const { selection, doc } = newState;
          if (!selection.empty || selection.from !== 0) return null;
          if (selection.$from.parent.isTextblock) return null;

          const next = writingSelectionAtStart(doc);
          if (next.from === selection.from && next.to === selection.to) return null;
          return withoutPinnedSelection(newState.tr.setSelection(next));
        },
        view: (view) => {
          applyEnabled(view, extension.storage.enabled);
          const overlay = document.createElement("div");
          overlay.className = "word-page-overlay";
          overlay.setAttribute("aria-hidden", "true");

          const syncOverlay = () => {
            const parent = view.dom.parentElement;
            if (!parent || parent === view.dom) return;
            if (view.dom.contains(overlay)) overlay.remove();
            parent.classList.add("word-page-frame");
            if (overlay.parentElement !== parent) parent.append(overlay);
            overlay.style.top = `${view.dom.offsetTop}px`;
            overlay.style.left = `${view.dom.offsetLeft}px`;
            overlay.style.width = "0";
            overlay.style.height = "0";

            if (!extension.storage.enabled) {
              overlay.replaceChildren();
              delete overlay.dataset.layout;
              return;
            }

            syncWordPageOverlay(overlay, view.dom, extension.storage.chrome);
          };

          let frame = 0;
          let overlayFrame = 0;
          const paintOverlay = () => {
            cancelAnimationFrame(overlayFrame);
            overlayFrame = requestAnimationFrame(syncOverlay);
          };
          const queue = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
              recount(view, extension.storage.enabled, extension.storage);
              syncOverlay();
            });
          };

          const observer = new ResizeObserver(queue);
          observer.observe(view.dom);
          queue();

          return {
            update(current, prevState) {
              applyEnabled(current, extension.storage.enabled);
              if (!extension.storage.enabled) {
                queue();
                return;
              }
              const prev = paginationKey.getState(prevState);
              const next = paginationKey.getState(current.state);
              if (
                current.state.doc !== prevState.doc ||
                prev?.pageCount !== next?.pageCount
              ) {
                queue();
                return;
              }
              paintOverlay();
            },
            destroy() {
              cancelAnimationFrame(frame);
              cancelAnimationFrame(overlayFrame);
              observer.disconnect();
              const parent = overlay.parentElement;
              overlay.remove();
              parent?.classList.remove("word-page-frame");
            },
          };
        },
      }),
    ];
  },
});

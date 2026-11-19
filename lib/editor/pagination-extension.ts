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
    relaxedSide: true,
    raw: true,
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
      relaxedSide: true,
      raw: true,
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

const DRAG_THRESHOLD = 4;

type SelectionHold = {
  suppressingSelectionUpdates?: boolean;
};

type PageDrag = {
  anchor: number;
  head: number;
  x: number;
  y: number;
  lastY: number;
  moved: boolean;
  owned: boolean;
};

type DragSide = -1 | 1;

function selectionObserver(view: EditorView) {
  return (view as EditorView & { domObserver?: SelectionHold }).domObserver;
}

function holdNativeSelection(view: EditorView, held: boolean) {
  const observer = selectionObserver(view);
  if (observer) observer.suppressingSelectionUpdates = held;
}

function releaseMouseSelection(view: EditorView) {
  const input = (
    view as EditorView & {
      input?: { mouseDown?: { allowDefault?: boolean; delayedSelectionSync?: boolean } | null };
    }
  ).input;
  const mouseDown = input?.mouseDown;
  if (!mouseDown) return;
  // Chrome recusa atualizar a seleção do DOM enquanto o arraste nativo
  // está ativo. Sem isso, subir o ponteiro continua na seleção do browser.
  mouseDown.allowDefault = false;
  mouseDown.delayedSelectionSync = false;
}

function dragTarget(target: EventTarget | null) {
  if (target instanceof Element) return target;
  if (target instanceof Text) return target.parentElement;
  return null;
}

function isDragControl(target: EventTarget | null) {
  const element = dragTarget(target);
  if (!element) return false;
  return Boolean(
    element.closest(
      "a, button, input, textarea, select, summary, [role='button'], .structure-skeleton-action",
    ),
  );
}

function clampDocPos(doc: ProseMirrorNode, pos: number) {
  return Math.max(0, Math.min(pos, doc.content.size));
}

function caretMatchesPoint(view: EditorView, pos: number, x: number, y: number) {
  try {
    const box = view.coordsAtPos(pos);
    const line = Math.max(box.bottom - box.top, 12);
    if (y < box.top - 2 || y > box.bottom + 2) return false;
    return Math.abs(box.left - x) <= Math.max(line, 28);
  } catch {
    return false;
  }
}

function directTextPos(view: EditorView, x: number, y: number) {
  const coords = view.posAtCoords({ left: x, top: y });
  if (!coords) return null;
  const $pos = view.state.doc.resolve(clampDocPos(view.state.doc, coords.pos));
  if (!$pos.parent.isTextblock) return null;
  if (!caretMatchesPoint(view, $pos.pos, x, y)) return null;
  return $pos.pos;
}

function posInTextblock(
  view: EditorView,
  from: number,
  to: number,
  x: number,
  y: number,
  side: DragSide,
) {
  if (from >= to) return from;

  let low = from;
  let high = to;
  while (low < high) {
    const mid = (low + high) >> 1;
    const box = view.coordsAtPos(mid, 1);
    if (box.bottom < y) low = mid + 1;
    else if (box.top > y) high = mid;
    else if (box.left <= x) low = mid + 1;
    else high = mid;
  }

  if (side < 0 && low > from) {
    const here = view.coordsAtPos(low, 1);
    const prev = view.coordsAtPos(low - 1, 1);
    // O limite da linha pertence à linha de baixo. Subindo, o ponteiro
    // ainda está na linha de cima.
    if (here.top > y && prev.bottom >= y - 1) return low - 1;
  }

  return low;
}

function nearestTextPos(view: EditorView, x: number, y: number, side: DragSide) {
  const found: { current: { pos: number; node: ProseMirrorNode; dist: number; top: number } | null } = {
    current: null,
  };

  view.state.doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    const dom = view.nodeDOM(pos);
    if (!(dom instanceof HTMLElement)) return false;

    for (const rect of dom.getClientRects()) {
      if (rect.width < 1 && rect.height < 1) continue;
      const dist = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
      const best = found.current;
      const closer = !best || dist < best.dist - 0.5;
      const sameBand = Boolean(best && Math.abs(dist - best.dist) <= 0.5);
      // Na folga entre duas linhas, subir fica na de cima e descer na de baixo.
      const preferred =
        sameBand && best !== null && (side < 0 ? rect.top < best.top : rect.top >= best.top);
      if (closer || preferred) found.current = { pos, node, dist, top: rect.top };
    }
    return false;
  });

  const best = found.current;
  if (!best) return null;

  const from = best.pos + 1;
  const to = Math.max(from, best.pos + best.node.nodeSize - 1);
  try {
    return posInTextblock(view, from, to, x, y, side);
  } catch {
    return from;
  }
}

function pointerWritingPos(view: EditorView, x: number, y: number, side: DragSide) {
  const direct = directTextPos(view, x, y);
  if (direct != null) {
    try {
      const box = view.coordsAtPos(direct, side);
      const mid = (box.top + box.bottom) / 2;
      const line = Math.max(box.bottom - box.top, 12);
      const snappedDown = side < 0 && mid > y + line;
      const snappedUp = side > 0 && mid < y - line;
      if (!snappedDown && !snappedUp) return direct;
    } catch {
      return direct;
    }
  }
  return nearestTextPos(view, x, y, side);
}

function textSelectionBetween(view: EditorView, anchor: number, head: number) {
  const doc = view.state.doc;
  return TextSelection.between(
    doc.resolve(clampDocPos(doc, anchor)),
    doc.resolve(clampDocPos(doc, head)),
  );
}

function pointerTokenRange(view: EditorView, pos: number, block: boolean) {
  const $pos = view.state.doc.resolve(clampDocPos(view.state.doc, pos));
  if (!$pos.parent.isTextblock) return null;
  if (block) return { from: $pos.start(), to: $pos.end() };

  const text = $pos.parent.textContent;
  if (!text) return null;
  let index = Math.min($pos.parentOffset, text.length - 1);
  if (index > 0 && /\s/.test(text[index] ?? "") && !/\s/.test(text[index - 1] ?? "")) index -= 1;

  const word = /[\p{L}\p{N}]/u;
  const space = /\s/u;
  const sample = text[index] ?? "";
  const kind = word.test(sample) ? word : space.test(sample) ? space : null;
  const same = (char: string) => (kind ? kind.test(char) : !word.test(char) && !space.test(char));

  let start = index;
  let end = index + 1;
  while (start > 0 && same(text[start - 1] ?? "")) start -= 1;
  while (end < text.length && same(text[end] ?? "")) end += 1;
  if (start === end) return null;
  return { from: $pos.start() + start, to: $pos.start() + end };
}

function bindPageDrag(view: EditorView, enabled: () => boolean, onOwnedRelease: () => void) {
  let drag: PageDrag | null = null;
  let applying = false;
  let releaseTimer = 0;
  let pump = 0;
  let lock: ReturnType<typeof textSelectionBetween> | null = null;

  const stopPump = () => {
    cancelAnimationFrame(pump);
    pump = 0;
  };

  const applyDragSelection = () => {
    if (!drag?.owned || view.isDestroyed || applying) return;
    const selection = textSelectionBetween(view, drag.anchor, drag.head);
    holdNativeSelection(view, true);
    releaseMouseSelection(view);
    if (view.state.selection.eq(selection)) return;

    applying = true;
    try {
      const tr = withoutPinnedSelection(view.state.tr.setSelection(selection));
      tr.setMeta("pointer", true);
      view.dispatch(tr);
    } finally {
      applying = false;
    }
  };

  const rememberRelease = () => {
    const selection = view.state.selection;
    lock = selection;
    window.clearTimeout(releaseTimer);
    const release = () => {
      if (view.isDestroyed) return;
      if (drag?.owned) return;
      releaseMouseSelection(view);
      if (!view.state.selection.eq(selection)) {
        applying = true;
        try {
          view.dispatch(withoutPinnedSelection(view.state.tr.setSelection(selection)));
        } finally {
          applying = false;
        }
      }
      holdNativeSelection(view, false);
      lock = null;
    };
    requestAnimationFrame(release);
    releaseTimer = window.setTimeout(release, 80);
  };

  const finishDrag = () => {
    if (!drag) return;
    const owned = drag.owned;
    if (owned) applyDragSelection();
    else if (!drag.moved) {
      const selection = textSelectionBetween(view, drag.anchor, drag.head);
      if (!view.state.selection.eq(selection)) {
        applying = true;
        try {
          releaseMouseSelection(view);
          view.dispatch(withoutPinnedSelection(view.state.tr.setSelection(selection)));
        } finally {
          applying = false;
        }
      }
    }
    drag = null;
    stopPump();
    if (!owned) {
      holdNativeSelection(view, false);
      return;
    }
    onOwnedRelease();
    rememberRelease();
  };

  const onMouseDown = (event: MouseEvent) => {
    window.clearTimeout(releaseTimer);
    holdNativeSelection(view, false);
    lock = null;
    drag = null;
    stopPump();

    if (!enabled() || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (isDragControl(event.target)) return;
    if (!(event.target instanceof Node) || !view.dom.contains(event.target)) return;

    const point = pointerWritingPos(view, event.clientX, event.clientY, 1);
    if (point == null) return;

    if (event.detail > 1) {
      const range = pointerTokenRange(view, point, event.detail > 2);
      if (!range) return;
      event.preventDefault();
      const selection = TextSelection.create(view.state.doc, range.from, range.to);
      if (!view.state.selection.eq(selection)) {
        view.dispatch(withoutPinnedSelection(view.state.tr.setSelection(selection)));
      }
      return;
    }

    const anchor = event.shiftKey ? view.state.selection.anchor : point;

    drag = {
      anchor,
      head: point,
      x: event.clientX,
      y: event.clientY,
      lastY: event.clientY,
      moved: false,
      owned: false,
    };
    if (!view.hasFocus()) view.focus();
  };

  const onMouseDownBubble = (event: Event) => {
    if (!(event instanceof MouseEvent) || !drag || event.button !== 0) return;
    // Depois que o editor registrou o clique. Cancelar a ação nativa impede
    // o browser de transformar a subida num arrasto de texto e engolir o resto
    // do gesto.
    event.preventDefault();
  };

  const onSelectStart = (event: Event) => {
    if (!drag) return;
    event.preventDefault();
  };

  const onMouseMove = (event: Event) => {
    if (!(event instanceof MouseEvent) || !drag || (event.buttons & 1) === 0) return;

    const moved =
      Math.abs(event.clientX - drag.x) > DRAG_THRESHOLD ||
      Math.abs(event.clientY - drag.y) > DRAG_THRESHOLD;
    if (!drag.moved && !moved) return;
    drag.moved = true;

    const side: DragSide = event.clientY < drag.lastY ? -1 : 1;
    drag.lastY = event.clientY;
    const head = pointerWritingPos(view, event.clientX, event.clientY, side);
    if (head != null) drag.head = head;

    // The page floats sit above the text. Moving up, the browser drops the
    // range into that geometry and the drag collapses into a click.
    drag.owned = true;

    if (!pump) {
      const tick = () => {
        if (!drag?.owned) return;
        holdNativeSelection(view, true);
        pump = requestAnimationFrame(tick);
      };
      pump = requestAnimationFrame(tick);
    }
    applyDragSelection();
  };

  const onSelectionChange = () => {
    if (drag?.owned) {
      applyDragSelection();
      return;
    }
    if (!lock || applying || view.isDestroyed || view.state.selection.eq(lock)) return;
    applying = true;
    try {
      releaseMouseSelection(view);
      view.dispatch(withoutPinnedSelection(view.state.tr.setSelection(lock)));
    } finally {
      applying = false;
    }
  };

  view.dom.addEventListener("mousedown", onMouseDown, true);
  view.root.addEventListener("mousedown", onMouseDownBubble);
  view.dom.addEventListener("selectstart", onSelectStart, true);
  view.root.addEventListener("mousemove", onMouseMove, true);
  view.root.addEventListener("mouseup", finishDrag, true);
  view.dom.ownerDocument.addEventListener("selectionchange", onSelectionChange);

  return () => {
    window.clearTimeout(releaseTimer);
    stopPump();
    holdNativeSelection(view, false);
    drag = null;
    lock = null;
    view.dom.removeEventListener("mousedown", onMouseDown, true);
    view.root.removeEventListener("mousedown", onMouseDownBubble);
    view.dom.removeEventListener("selectstart", onSelectStart, true);
    view.root.removeEventListener("mousemove", onMouseMove, true);
    view.root.removeEventListener("mouseup", finishDrag, true);
    view.dom.ownerDocument.removeEventListener("selectionchange", onSelectionChange);
  };
}

const layingOut = new WeakSet<EditorView>();

function recount(view: EditorView, enabled: boolean, storage: PaginationStorage) {
  if (layingOut.has(view) || view.isDestroyed || !enabled || view.dom.offsetWidth <= 0) return;

  const wanted = measureWordPageCount(view.dom);
  const current = existingWordPageCount(view.dom) || 1;
  storage.pageCount = wanted === current ? current : wanted;
  if (wanted === current) {
    refreshWordPageMinHeight(view.dom);
    return;
  }

  layingOut.add(view);
  try {
    view.dispatch(view.state.tr.setMeta(PAGE_META, wanted));
  } finally {
    layingOut.delete(view);
  }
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
    let consumeClickUntil = 0;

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
          handleClick(view, pos, event) {
            if (!extension.storage.enabled || event.button !== 0) return false;
            if (performance.now() < consumeClickUntil) return true;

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
          const unbindDrag = bindPageDrag(
            view,
            () => extension.storage.enabled,
            () => {
              consumeClickUntil = performance.now() + 120;
            },
          );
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
              delete overlay.dataset.structure;
              delete overlay.dataset.vars;
              return;
            }

            syncWordPageOverlay(overlay, view.dom, extension.storage.chrome);
          };

          let frame = 0;
          let suppressResize = false;
          const queue = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
              frame = 0;
              const before = view.dom.style.minHeight;
              recount(view, extension.storage.enabled, extension.storage);
              if (view.dom.style.minHeight !== before) suppressResize = true;
              syncOverlay();
            });
          };

          const observer = new ResizeObserver(() => {
            if (suppressResize) {
              suppressResize = false;
              return;
            }
            queue();
          });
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
                current.state.doc === prevState.doc &&
                prev?.pageCount === next?.pageCount
              ) {
                return;
              }
              queue();
            },
            destroy() {
              unbindDrag();
              cancelAnimationFrame(frame);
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

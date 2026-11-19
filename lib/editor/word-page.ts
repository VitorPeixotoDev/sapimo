export const WORD_PAGE_WIDTH = "210mm";
export const WORD_PAGE_HEIGHT = "297mm";
export const WORD_PAGE_MARGIN = "25.4mm";
export const WORD_PAGE_GAP = "20px";

export const WORD_PAGE_CLASS = "word-with-pages";

function markLayoutOnly(node: HTMLElement) {
  // These nodes only hold the page geometry. Leaving them editable to the
  // browser (user-select and pointer-events are off in CSS) lets a drag
  // cross the gap. contenteditable=false turns each float into a wall:
  // Firefox then shows the arrow cursor and ignores selection until scroll.
  node.draggable = false;
  node.setAttribute("aria-hidden", "true");
  node.setAttribute("contenteditable", "true");
}

export function createWordPageBreak(
  pageNumber = 1,
  options?: { pageCount?: number; header?: string; footerLabel?: string },
): HTMLElement {
  const page = document.createElement("div");
  page.className = "word-page-break";
  markLayoutOnly(page);

  const slot = document.createElement("div");
  slot.className = "word-page-slot";
  markLayoutOnly(slot);

  const breaker = document.createElement("div");
  breaker.className = "word-page-breaker";
  markLayoutOnly(breaker);

  const footer = document.createElement("div");
  footer.className = "word-page-footer";
  const number = document.createElement("span");
  number.className = "word-page-number";
  number.textContent = options?.footerLabel ?? String(pageNumber);
  footer.append(number);

  const gap = document.createElement("div");
  gap.className = "word-page-gap";

  const header = document.createElement("div");
  header.className = "word-page-header";
  if (options?.header) header.textContent = options.header;

  breaker.append(footer, gap, header);
  page.append(slot, breaker);
  return page;
}

export function createWordPaginationRoot(): HTMLElement {
  const root = document.createElement("div");
  root.dataset.wordPagination = "true";
  markLayoutOnly(root);
  return root;
}

function ensureContentProbe(root: HTMLElement) {
  let probe = root.querySelector(":scope > .word-content-probe");
  if (!(probe instanceof HTMLElement)) {
    probe = document.createElement("span");
    probe.className = "word-content-probe";
    root.append(probe);
  }
  return probe;
}

export function createWordFirstPageHeader(text = ""): HTMLElement {
  const header = document.createElement("div");
  header.className = "word-first-page-header";
  markLayoutOnly(header);
  if (text) header.textContent = text;
  return header;
}

export type WordPageChrome = {
  header: string;
  footerMode: "number" | "ofTotal" | "none";
};

export function applyWordPageChrome(root: HTMLElement, chrome: WordPageChrome) {
  root.dataset.pageHeader = chrome.header;
  root.dataset.footerMode = chrome.footerMode;
}

function chromeFromRoot(root: HTMLElement): WordPageChrome {
  const footerMode = root.dataset.footerMode;
  return {
    header: root.dataset.pageHeader ?? "",
    footerMode:
      footerMode === "ofTotal" || footerMode === "none" ? footerMode : "number",
  };
}

export function syncWordPagination(root: HTMLElement, pageCount: number) {
  const count = Math.max(1, pageCount);
  const chrome = chromeFromRoot(root);
  const breaks = [...root.querySelectorAll(":scope > .word-page-break")];
  while (breaks.length > count) {
    breaks.pop()?.remove();
  }
  while (root.querySelectorAll(":scope > .word-page-break").length < count) {
    const index = root.querySelectorAll(":scope > .word-page-break").length;
    const pageNumber = index + 1;
    root.append(
      createWordPageBreak(pageNumber, {
        pageCount: count,
        header: chrome.header,
        footerLabel: formatFooter(pageNumber, count, chrome.footerMode),
      }),
    );
  }

  const next = [...root.querySelectorAll(":scope > .word-page-break")];
  next.forEach((node, index) => {
    node.classList.toggle("is-first", index === 0);
    node.classList.toggle("is-last", index === next.length - 1);
    const number = node.querySelector(".word-page-number");
    if (number) number.textContent = formatFooter(index + 1, count, chrome.footerMode);
    const header = node.querySelector(".word-page-header");
    if (header) header.textContent = chrome.header;
  });
  ensureContentProbe(root);
}

function formatFooter(
  pageNumber: number,
  pageCount: number,
  mode: WordPageChrome["footerMode"],
) {
  if (mode === "none") return "";
  if (mode === "ofTotal") return `${pageNumber} / ${pageCount}`;
  return String(pageNumber);
}

const OVERLAY_VARS = [
  "--word-page-width",
  "--word-page-height",
  "--word-page-margin",
  "--word-page-gap",
  "--word-content-height",
] as const;

type OverlayBox = { left: number; top: number; width: number; height: number };

function copyPageVars(from: HTMLElement, to: HTMLElement) {
  const style = getComputedStyle(from);
  for (const name of OVERLAY_VARS) {
    const value = style.getPropertyValue(name).trim();
    if (value) to.style.setProperty(name, value);
  }
}

function neutralizeOverlayPiece(node: HTMLElement) {
  // The painted margin sits above the text. A nested editing host there
  // makes Firefox switch to the arrow while the pointer moves upward.
  const elements = [node, ...node.querySelectorAll<HTMLElement>("*")];
  for (const element of elements) {
    element.removeAttribute("contenteditable");
    element.removeAttribute("data-text-inert");
  }
}

function placeOverlayPiece(node: HTMLElement, box: OverlayBox) {
  neutralizeOverlayPiece(node);
  node.classList.add("word-page-overlay-piece");
  node.style.position = "absolute";
  node.style.left = `${box.left}px`;
  node.style.top = `${box.top}px`;
  node.style.width = `${box.width}px`;
  node.style.height = `${box.height}px`;
  node.style.margin = "0";
  node.style.right = "auto";
  node.style.float = "none";
  node.style.clear = "none";
}

function overlayBreaker(pageNumber: number, pageCount: number, chrome: WordPageChrome) {
  const page = createWordPageBreak(pageNumber, {
    pageCount,
    header: chrome.header,
    footerLabel: formatFooter(pageNumber, pageCount, chrome.footerMode),
  });
  const breaker = page.querySelector(".word-page-breaker");
  if (!(breaker instanceof HTMLElement)) return null;
  breaker.classList.toggle("is-last", pageNumber === pageCount);
  breaker.classList.toggle("is-first", pageNumber === 1);
  return breaker;
}

function localBox(node: HTMLElement, origin: DOMRect, scale: number): OverlayBox {
  const rect = node.getBoundingClientRect();
  return {
    left: (rect.left - origin.left) / scale,
    top: (rect.top - origin.top) / scale,
    width: rect.width / scale,
    height: rect.height / scale,
  };
}

export function syncWordPageOverlay(
  overlay: HTMLElement,
  editor: HTMLElement,
  chrome: WordPageChrome,
) {
  if (editor.offsetWidth <= 0) return;

  const scale = editor.getBoundingClientRect().width / editor.offsetWidth || 1;
  const origin = editor.getBoundingClientRect();
  const header = editor.querySelector(".word-first-page-header");
  const breakers = [...editor.querySelectorAll(".word-page-breaker")].filter(
    (node): node is HTMLElement => node instanceof HTMLElement,
  );
  if (!(header instanceof HTMLElement) || breakers.length === 0) return;

  const boxes = [header, ...breakers].map((node) => localBox(node, origin, scale));
  if (boxes.some((box) => box.width < 1 || box.height < 1)) return;

  const structure = `${chrome.header}\n${chrome.footerMode}\n${breakers.length}`;
  const pieces = [...overlay.children].filter(
    (node): node is HTMLElement => node instanceof HTMLElement,
  );
  if (overlay.dataset.structure !== structure || pieces.length !== boxes.length) {
    copyPageVars(editor, overlay);
    const next: HTMLElement[] = [];
    const headerPiece = createWordFirstPageHeader(chrome.header);
    placeOverlayPiece(headerPiece, boxes[0]);
    next.push(headerPiece);
    breakers.forEach((_, index) => {
      const piece = overlayBreaker(index + 1, breakers.length, chrome);
      if (!piece) return;
      placeOverlayPiece(piece, boxes[index + 1]);
      next.push(piece);
    });
    overlay.replaceChildren(...next);
    overlay.dataset.structure = structure;
    overlay.dataset.vars = pageVarsKey(editor);
    rememberBoxes(next, boxes);
    return;
  }

  const vars = pageVarsKey(editor);
  if (overlay.dataset.vars !== vars) {
    copyPageVars(editor, overlay);
    overlay.dataset.vars = vars;
  }
  pieces.forEach((piece, index) => {
    const box = boxes[index];
    if (!box) return;
    const key = boxKey(box);
    if (piece.dataset.box === key) return;
    piece.style.left = `${box.left}px`;
    piece.style.top = `${box.top}px`;
    piece.style.width = `${box.width}px`;
    piece.style.height = `${box.height}px`;
    piece.dataset.box = key;
  });
}

function boxKey(box: OverlayBox) {
  return [box.left, box.top, box.width, box.height]
    .map((value) => String(Math.round(value)))
    .join(",");
}

function rememberBoxes(pieces: HTMLElement[], boxes: OverlayBox[]) {
  pieces.forEach((piece, index) => {
    const box = boxes[index];
    if (box) piece.dataset.box = boxKey(box);
  });
}

function pageVarsKey(from: HTMLElement) {
  const style = getComputedStyle(from);
  return OVERLAY_VARS.map((name) => style.getPropertyValue(name).trim()).join("|");
}

function layoutScale(root: HTMLElement) {
  const layoutWidth = root.offsetWidth;
  if (layoutWidth <= 0) return 1;
  return root.getBoundingClientRect().width / layoutWidth;
}

export function firstWritableElement(root: HTMLElement): HTMLElement | null {
  for (const child of root.children) {
    if (!(child instanceof HTMLElement)) continue;
    if (isChrome(child)) continue;
    if (
      child.classList.contains("word-page-slot") ||
      child.classList.contains("word-page-breaker") ||
      child.classList.contains("word-page-break")
    ) {
      continue;
    }
    return child;
  }
  return null;
}

function isChrome(node: Element) {
  if (!(node instanceof HTMLElement)) return false;
  return (
    node.hasAttribute("data-word-pagination") ||
    node.classList.contains("word-first-page-header") ||
    node.classList.contains("word-content-probe") ||
    node.classList.contains("sapiente-briefing")
  );
}

function isPageGeometry(node: HTMLElement) {
  return (
    isChrome(node) ||
    node.classList.contains("word-page-slot") ||
    node.classList.contains("word-page-breaker") ||
    node.classList.contains("word-page-break") ||
    node.classList.contains("word-page-overlay") ||
    node.classList.contains("word-page-overlay-piece")
  );
}

function contentBottom(root: HTMLElement) {
  const top = root.getBoundingClientRect().top;
  for (let index = root.children.length - 1; index >= 0; index -= 1) {
    const child = root.children[index];
    if (!(child instanceof HTMLElement) || isPageGeometry(child)) continue;
    if (child.classList.contains("word-page-contents")) return contentBottom(child);
    return child.getBoundingClientRect().bottom;
  }
  return top;
}

function contentAreaPx(root: HTMLElement) {
  const probe = root.querySelector(".word-content-probe");
  if (probe instanceof HTMLElement && probe.offsetHeight > 1) {
    return probe.offsetHeight;
  }

  const slot = root.querySelector(
    ".word-page-break:not(:first-child) .word-page-slot",
  );
  if (slot instanceof HTMLElement) {
    const margin = Number.parseFloat(getComputedStyle(slot).marginTop);
    if (Number.isFinite(margin) && margin > 1) return margin;
  }

  return 0;
}

const PAGE_EDGE_SLOP = 4;

export function existingWordPageCount(root: HTMLElement) {
  return root.querySelectorAll("[data-word-pagination] > .word-page-break").length;
}

function lastWordPageBreaker(root: HTMLElement) {
  return root.querySelector(
    "[data-word-pagination] > .word-page-break.is-last .word-page-breaker",
  );
}

function previousWordPageBreaker(root: HTMLElement) {
  const breakers = root.querySelectorAll(
    "[data-word-pagination] > .word-page-break:not(.is-last) .word-page-breaker",
  );
  const breaker = breakers[breakers.length - 1];
  return breaker instanceof HTMLElement ? breaker : null;
}

function pageStridePx(root: HTMLElement, area: number) {
  const full = root.querySelector(
    "[data-word-pagination] > .word-page-break:not(.is-last) .word-page-breaker",
  );
  if (full instanceof HTMLElement && full.offsetHeight > 1) {
    return area + full.offsetHeight;
  }

  const footer = root.querySelector(".word-page-footer");
  const header = root.querySelector(".word-first-page-header");
  const gap = Number.parseFloat(getComputedStyle(root).getPropertyValue("--word-page-gap"));
  return (
    area +
    (footer instanceof HTMLElement ? footer.offsetHeight : 0) +
    (header instanceof HTMLElement ? header.offsetHeight : 0) +
    (Number.isFinite(gap) ? gap : 0)
  );
}

export function measureWordPageCount(root: HTMLElement) {
  if (root.offsetWidth <= 0) {
    return Math.max(1, existingWordPageCount(root) || 1);
  }

  const current = existingWordPageCount(root);
  const area = contentAreaPx(root);

  if (area <= 1) {
    return Math.max(1, current || 1);
  }

  if (current === 0) {
    return Math.max(1, Math.ceil(root.scrollHeight / area));
  }

  const lastBreak = lastWordPageBreaker(root);
  if (!(lastBreak instanceof HTMLElement)) return Math.max(1, current);

  const scale = layoutScale(root);
  const contentEnd = contentBottom(root);
  const footerBox = lastBreak.getBoundingClientRect();
  // The writable area ends at the top of the last footer. A line that has
  // crossed it needs another page. Dropping that page in the same breath,
  // because the new float still looks empty, put the line back over the
  // footer and the count never settled.
  const pastContent = (contentEnd - footerBox.top) / scale;

  if (pastContent > PAGE_EDGE_SLOP) {
    return Math.min(200, current + Math.max(1, Math.ceil(pastContent / area)));
  }

  const previous = previousWordPageBreaker(root);
  if (!(previous instanceof HTMLElement)) return current;

  const abovePrevious = (previous.getBoundingClientRect().top - contentEnd) / scale;
  if (abovePrevious <= PAGE_EDGE_SLOP) return current;

  const stride = pageStridePx(root, area);
  if (stride <= 1) return Math.max(1, current - 1);

  const gap = (footerBox.top - contentEnd) / scale;
  const extra = Math.max(1, Math.ceil((gap - stride) / stride));
  return Math.max(1, current - extra);
}

export function refreshWordPageMinHeight(root: HTMLElement) {
  const lastBreak = lastWordPageBreaker(root);
  if (!(lastBreak instanceof HTMLElement)) {
    root.style.minHeight = "var(--word-page-height)";
    return;
  }

  const scale = layoutScale(root);
  const bottom =
    (lastBreak.getBoundingClientRect().bottom - root.getBoundingClientRect().top) /
    scale;
  const next = `${Math.max(Math.ceil(bottom), 1)}px`;
  if (root.style.minHeight !== next) root.style.minHeight = next;
}

export const WORD_PAGE_WIDTH = "210mm";
export const WORD_PAGE_HEIGHT = "297mm";
export const WORD_PAGE_MARGIN = "25.4mm";
export const WORD_PAGE_GAP = "20px";

export const WORD_PAGE_CLASS = "word-with-pages";

export function createWordPageBreak(
  pageNumber = 1,
  options?: { pageCount?: number; header?: string; footerLabel?: string },
): HTMLElement {
  const page = document.createElement("div");
  page.className = "word-page-break";
  page.contentEditable = "false";
  page.setAttribute("aria-hidden", "true");

  const slot = document.createElement("div");
  slot.className = "word-page-slot";
  slot.contentEditable = "false";

  const breaker = document.createElement("div");
  breaker.className = "word-page-breaker";
  breaker.contentEditable = "false";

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
  root.setAttribute("aria-hidden", "true");
  root.contentEditable = "false";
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
  header.setAttribute("aria-hidden", "true");
  header.contentEditable = "false";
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

function contentBottom(root: HTMLElement) {
  let bottom = root.getBoundingClientRect().top;

  const visit = (node: Element) => {
    if (isChrome(node)) return;
    if (node.classList.contains("manual-page-break")) {
      bottom = Math.max(bottom, node.getBoundingClientRect().bottom);
      return;
    }
    if (node.classList.contains("word-page-contents")) {
      for (const child of node.children) visit(child);
      return;
    }
    bottom = Math.max(bottom, node.getBoundingClientRect().bottom);
  };

  for (const child of root.children) visit(child);
  return bottom;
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

export function existingWordPageCount(root: HTMLElement) {
  return root.querySelectorAll("[data-word-pagination] > .word-page-break").length;
}

function lastWordPageBreaker(root: HTMLElement) {
  return root.querySelector(
    "[data-word-pagination] > .word-page-break.is-last .word-page-breaker",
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
  const overflow =
    (contentBottom(root) - lastBreak.getBoundingClientRect().bottom) / scale;

  if (overflow > 8) {
    return Math.min(200, current + Math.ceil(overflow / area));
  }

  const header = root.querySelector(".word-first-page-header");
  const footer = root.querySelector(".word-page-footer");
  const gap = root.querySelector(".word-page-gap");
  const stride =
    area +
    (header instanceof HTMLElement ? header.offsetHeight : 0) +
    (footer instanceof HTMLElement ? footer.offsetHeight : 0) +
    (gap instanceof HTMLElement ? gap.offsetHeight : 0);

  if (overflow < -(area - 10) && stride > 1) {
    return Math.max(1, current + Math.floor(overflow / stride));
  }

  return current;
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
  root.style.minHeight = `${Math.max(bottom, 1)}px`;
}

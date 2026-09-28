import {
  MAX_TASTING_QUOTE,
  MIN_TASTING_QUOTE,
} from "@/lib/tasting/constants";
import type { TastingComment } from "@/lib/tasting/types";

export type QuoteAnchor = {
  quote: string;
  paragraphIndex: number;
  startOffset: number;
  endOffset: number;
};

export type HighlightSpan = {
  id: string;
  start: number;
  end: number;
};

export function normalizeQuote(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function readSelectionAnchor(article: HTMLElement): QuoteAnchor | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return null;
  }

  const range = selection.getRangeAt(0);
  if (!article.contains(range.commonAncestorContainer)) {
    return null;
  }

  const paragraph = closestParagraph(range.startContainer, article);
  if (!paragraph || !article.contains(paragraph)) return null;

  const paragraphIndex = Number(paragraph.dataset.p);
  if (!Number.isInteger(paragraphIndex) || paragraphIndex < 0) return null;

  const intersection = range.cloneRange();
  const bounds = document.createRange();
  bounds.selectNodeContents(paragraph);
  if (intersection.compareBoundaryPoints(Range.START_TO_START, bounds) < 0) {
    intersection.setStart(bounds.startContainer, bounds.startOffset);
  }
  if (intersection.compareBoundaryPoints(Range.END_TO_END, bounds) > 0) {
    intersection.setEnd(bounds.endContainer, bounds.endOffset);
  }

  const selected = intersection.toString();
  const quote = normalizeQuote(selected);
  if (
    quote.length < MIN_TASTING_QUOTE ||
    quote.length > MAX_TASTING_QUOTE
  ) {
    return null;
  }

  const pre = bounds.cloneRange();
  pre.setEnd(intersection.startContainer, intersection.startOffset);
  const startOffset = pre.toString().length;
  const endOffset = Math.min(
    startOffset + selected.length,
    paragraph.textContent?.length ?? startOffset + selected.length,
  );

  if (endOffset <= startOffset) return null;

  return {
    quote,
    paragraphIndex,
    startOffset,
    endOffset,
  };
}

export function selectionToolbarPoint(article: HTMLElement) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return null;
  }
  const range = selection.getRangeAt(0);
  if (!article.contains(range.commonAncestorContainer)) return null;
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left + rect.width / 2,
  };
}

export function highlightsForParagraph(
  comments: TastingComment[],
  paragraphIndex: number,
  text: string,
  sourceOffset = 0,
) {
  const spans: HighlightSpan[] = [];

  for (const comment of comments) {
    if (!comment.quote) continue;
    let start = -1;
    let end = -1;

    if (
      comment.paragraphIndex === paragraphIndex &&
      comment.startOffset != null &&
      comment.endOffset != null &&
      comment.endOffset > comment.startOffset
    ) {
      start = Math.max(0, comment.startOffset);
      end = comment.endOffset;
    } else if (comment.paragraphIndex === paragraphIndex && comment.quote) {
      const index = text.indexOf(comment.quote);
      if (index >= 0) {
        start = sourceOffset + index;
        end = start + comment.quote.length;
      }
    } else if (comment.paragraphIndex == null && comment.quote) {
      const index = text.indexOf(comment.quote);
      if (index >= 0) {
        start = sourceOffset + index;
        end = start + comment.quote.length;
      }
    }

    if (end > start) {
      const localStart = start - sourceOffset;
      const localEnd = end - sourceOffset;
      if (localEnd > 0 && localStart < text.length) {
        spans.push({
          id: comment.id,
          start: Math.max(0, localStart),
          end: Math.min(text.length, localEnd),
        });
      }
    }
  }

  return spans.sort((a, b) => a.start - b.start || b.end - a.end);
}

export function splitHighlightedText(
  text: string,
  spans: HighlightSpan[],
) {
  const parts: { text: string; id?: string }[] = [];
  let cursor = 0;

  for (const span of spans) {
    const start = Math.max(cursor, span.start);
    const end = Math.min(text.length, span.end);
    if (end <= start) continue;
    if (start > cursor) {
      parts.push({ text: text.slice(cursor, start) });
    }
    parts.push({ text: text.slice(start, end), id: span.id });
    cursor = end;
  }

  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor) });
  }

  return parts;
}

export function expandOffsetToWord(text: string, offset: number) {
  const length = text.length;
  if (length === 0) return { start: 0, end: 0 };

  let index = Math.max(0, Math.min(length - 1, offset));
  if (/\s/.test(text[index] ?? "")) {
    let left = index;
    while (left > 0 && /\s/.test(text[left] ?? "")) left -= 1;
    let right = index;
    while (right < length && /\s/.test(text[right] ?? "")) right += 1;
    index = right < length ? right : left;
  }

  let start = index;
  let end = Math.min(length, index + 1);
  while (start > 0 && !/\s/.test(text[start - 1] ?? "")) start -= 1;
  while (end < length && !/\s/.test(text[end] ?? "")) end += 1;
  return { start, end };
}

export function textOffsetAtPoint(root: HTMLElement, x: number, y: number) {
  const length = root.textContent?.length ?? 0;
  if (length === 0) return null;
  const bounds = root.getBoundingClientRect();
  if (
    x < bounds.left - 20 ||
    x > bounds.right + 20 ||
    y < bounds.top - 20 ||
    y > bounds.bottom + 20
  ) {
    return null;
  }

  const fromCaret = caretOffset(root, x, y);
  if (fromCaret != null) return fromCaret;
  return offsetFromCharacterRects(root, x, y, length);
}

export function rectsForTextOffsets(
  root: HTMLElement,
  start: number,
  end: number,
) {
  if (end <= start) return [];
  const range = rangeForTextOffsets(root, start, end);
  if (!range) return [];
  return Array.from(range.getClientRects()).filter(
    (rect) => rect.width > 0 || rect.height > 0,
  );
}

function caretOffset(root: HTMLElement, x: number, y: number) {
  const hit = caretFromPoint(x, y);
  if (!hit || !root.contains(hit.node)) return null;
  return offsetWithin(root, hit.node, hit.offset);
}

function caretFromPoint(x: number, y: number) {
  const anyDoc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (
      x: number,
      y: number,
    ) => { offsetNode: Node; offset: number } | null;
  };
  const range = anyDoc.caretRangeFromPoint?.(x, y);
  if (range) return { node: range.startContainer, offset: range.startOffset };
  const position = anyDoc.caretPositionFromPoint?.(x, y);
  if (!position) return null;
  return { node: position.offsetNode, offset: position.offset };
}

function offsetFromCharacterRects(
  root: HTMLElement,
  x: number,
  y: number,
  length: number,
) {
  let low = 0;
  let high = length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const end = Math.min(length, mid + 1);
    const rect = characterRect(root, mid, end);
    if (!rect) return nearestCharacterOffset(root, x, y, length);
    if (y > rect.bottom + 3) low = end;
    else if (y < rect.top - 3) high = mid;
    else if (x >= rect.right - 0.5) low = end;
    else if (x < rect.left) high = mid;
    else return x > rect.left + rect.width / 2 ? end : mid;
  }
  return Math.max(0, Math.min(length, low));
}

function characterRect(root: HTMLElement, start: number, end: number) {
  const range = rangeForTextOffsets(root, start, end);
  const rect = range?.getClientRects()[0] ?? range?.getBoundingClientRect();
  if (!rect || rect.height === 0) return null;
  return rect;
}

function nearestCharacterOffset(
  root: HTMLElement,
  x: number,
  y: number,
  length: number,
) {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  const step = Math.max(1, Math.floor(length / 80));
  for (let index = 0; index < length; index += step) {
    const rect = characterRect(root, index, Math.min(length, index + 1));
    if (!rect) continue;
    const dx = x - (rect.left + rect.width / 2);
    const dy = y - (rect.top + rect.height / 2);
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  }
  return best;
}

function rangeForTextOffsets(root: HTMLElement, start: number, end: number) {
  const startPos = locateOffset(root, start);
  const endPos = locateOffset(root, end);
  if (!startPos || !endPos) return null;
  const range = document.createRange();
  range.setStart(startPos.node, startPos.offset);
  range.setEnd(endPos.node, endPos.offset);
  return range;
}

function locateOffset(root: HTMLElement, target: number) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let seen = 0;
  let last: Text | null = null;
  let node = walker.nextNode();
  while (node) {
    last = node as Text;
    const length = last.data.length;
    if (target <= seen + length) {
      return { node: last, offset: Math.max(0, target - seen) };
    }
    seen += length;
    node = walker.nextNode();
  }
  if (last) return { node: last, offset: last.data.length };
  return null;
}

function offsetWithin(root: HTMLElement, node: Node, offset: number) {
  if (node.nodeType === Node.TEXT_NODE) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let seen = 0;
    let current = walker.nextNode();
    while (current) {
      if (current === node) return seen + offset;
      seen += current.textContent?.length ?? 0;
      current = walker.nextNode();
    }
    return null;
  }

  if (!(node instanceof Element)) return null;
  const child = node.childNodes[offset];
  if (child) return offsetWithin(root, child, 0);
  return root.textContent?.length ?? 0;
}

function closestParagraph(node: Node, article: HTMLElement) {
  const element = node instanceof Element ? node : node.parentElement;
  const paragraph = element?.closest("[data-p]");
  if (!(paragraph instanceof HTMLElement) || !article.contains(paragraph)) {
    return null;
  }
  return paragraph;
}

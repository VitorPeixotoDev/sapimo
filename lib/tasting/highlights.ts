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
      end = Math.min(text.length, comment.endOffset);
    } else if (comment.paragraphIndex === paragraphIndex && comment.quote) {
      const index = text.indexOf(comment.quote);
      if (index >= 0) {
        start = index;
        end = index + comment.quote.length;
      }
    } else if (comment.paragraphIndex == null && comment.quote) {
      const index = text.indexOf(comment.quote);
      if (index >= 0) {
        start = index;
        end = index + comment.quote.length;
      }
    }

    if (end > start) {
      spans.push({ id: comment.id, start, end });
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

function closestParagraph(node: Node, article: HTMLElement) {
  const element = node instanceof Element ? node : node.parentElement;
  const paragraph = element?.closest("[data-p]");
  if (!(paragraph instanceof HTMLElement) || !article.contains(paragraph)) {
    return null;
  }
  return paragraph;
}

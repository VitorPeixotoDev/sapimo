"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { HighlightedParagraph, ReadingNoteToolbar } from "@/components/dashboard/reading-note";
import {
  expandOffsetToWord,
  normalizeQuote,
  textOffsetAtPoint,
  type QuoteAnchor,
} from "@/lib/tasting/highlights";
import {
  MAX_TASTING_QUOTE,
  MIN_TASTING_QUOTE,
} from "@/lib/tasting/constants";
import {
  sliceTastingRuns,
  type TastingRun,
} from "@/lib/tasting/content";
import {
  layoutKindlePages,
  pageForAnchor,
  type KindleSlice,
} from "@/lib/tasting/paginate";
import type { TastingComment } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

export type KindleProgress = {
  page: number;
  total: number;
  ratio: number;
};

const HOLD_TO_SELECT_MS = 480;
const HOLD_JITTER_PX = 16;
const PAGE_SWIPE_PX = 8;

type Gesture = {
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  t: number;
  pointerId: number;
  pointerType: string;
  selecting: boolean;
  moved: boolean;
  paged: boolean;
  anchorStart: number;
  anchorEnd: number;
  paragraphIndex: number;
};

type LiveSelection = {
  paragraphIndex: number;
  start: number;
  end: number;
};

export function TastingKindleStage({
  paragraphs,
  formatting = [],
  comments,
  openingKey = "",
  renderOpening,
  ending,
  fontFamily,
  fontSize,
  lineHeight,
  fontWeight,
  justify,
  muted,
  highlightColor,
  selectionColor,
  page,
  suspended = false,
  onPageChange,
  onProgress,
  onToggleChrome,
  onOpenHighlight,
  onComposeNote,
  className,
}: {
  paragraphs: string[];
  formatting?: TastingRun[][];
  comments: TastingComment[];
  openingKey?: string;
  renderOpening?: (labelled: boolean) => ReactNode;
  ending?: ReactNode;
  fontFamily: string;
  fontSize: string;
  lineHeight: number;
  fontWeight: number;
  justify: boolean;
  muted: string;
  highlightColor: string;
  selectionColor: string;
  page: number;
  suspended?: boolean;
  onPageChange: (page: number) => void;
  onProgress?: (progress: KindleProgress) => void;
  onToggleChrome?: () => void;
  onOpenHighlight: (id: string) => void;
  onComposeNote: (anchor: QuoteAnchor) => void;
  className?: string;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const probeHostRef = useRef<HTMLDivElement>(null);
  const openingProbeRef = useRef<HTMLDivElement>(null);
  const paragraphProbeRef = useRef<HTMLParagraphElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const anchorRef = useRef<{
    ending: boolean;
    paragraphIndex: number;
    offset: number;
  } | null>(null);
  const pageSignatureRef = useRef("");
  const pageRef = useRef(page);
  const pagesRef = useRef<KindleSlice[][]>([[]]);
  const hasEndingRef = useRef(false);
  const onPageChangeRef = useRef(onPageChange);
  const onProgressRef = useRef(onProgress);
  const selectionRef = useRef<LiveSelection | null>(null);
  pageRef.current = page;
  onPageChangeRef.current = onPageChange;
  onProgressRef.current = onProgress;

  const [layoutEpoch, setLayoutEpoch] = useState(0);
  const [pages, setPages] = useState<KindleSlice[][]>([[]]);
  const [fontEpoch, setFontEpoch] = useState(0);
  const [selection, setSelection] = useState<LiveSelection | null>(null);
  const [selectionReady, setSelectionReady] = useState(false);
  const [rects, setRects] = useState<DOMRect[]>([]);
  const [direction, setDirection] = useState(0);
  const previousPage = useRef(page);

  const hasEnding = ending != null;
  pagesRef.current = pages;
  hasEndingRef.current = hasEnding;
  const total = Math.max(1, pages.length + (hasEnding ? 1 : 0));
  const safePage = Math.min(page, total - 1);
  const onEnding = hasEnding && safePage >= pages.length;
  const slices = onEnding ? [] : (pages[safePage] ?? []);

  function rememberSelection(next: LiveSelection | null) {
    selectionRef.current = next;
    setSelection(next);
  }

  useEffect(() => {
    let cancelled = false;
    void document.fonts?.ready.then(() => {
      if (!cancelled) setFontEpoch((value) => value + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    let width = node.clientWidth;
    let height = node.clientHeight;
    const observer = new ResizeObserver(() => {
      const nextWidth = node.clientWidth;
      const nextHeight = node.clientHeight;
      if (
        Math.abs(nextWidth - width) < 8 &&
        Math.abs(nextHeight - height) < 8
      ) {
        return;
      }
      width = nextWidth;
      height = nextHeight;
      setLayoutEpoch((value) => value + 1);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const node = contentRef.current;
    const probe = paragraphProbeRef.current;
    const host = probeHostRef.current;
    if (!node || !probe || !host) return;
    const width = node.clientWidth;
    const height = node.clientHeight;
    if (width <= 0 || height <= 0) return;
    const box = textBox(node);
    host.style.width = `${box.width}px`;

    const openingHeight = Math.ceil(
      openingProbeRef.current?.getBoundingClientRect().height ?? 0,
    );
    const next = layoutKindlePages({
      paragraphs,
      pageHeight: box.height,
      openingHeight,
      measure: (text, paragraphIndex, startOffset) => {
        const scene = paragraphs[paragraphIndex] === "* * *";
        probe.className = scene
          ? "m-0 py-8 text-center indent-0 tracking-[0.45em]"
          : startOffset > 0
            ? "m-0 indent-0"
            : "m-0 indent-[2em]";
        paintProbe(
          probe,
          text || "\u00a0",
          sliceTastingRuns(formatting[paragraphIndex] ?? [], startOffset, text.length),
        );
        return Math.ceil(probe.getBoundingClientRect().height);
      },
    });
    const signature = next
      .map((pageSlices) =>
        pageSlices
          .map(
            (slice) =>
              `${slice.paragraphIndex}:${slice.startOffset}:${slice.text.length}`,
          )
          .join("|"),
      )
      .join("\n");
    if (signature !== pageSignatureRef.current) {
      pageSignatureRef.current = signature;
      setPages(next);
    }

    const anchor = anchorRef.current;
    const endingIndex = next.length;
    const located = !anchor
      ? null
      : anchor.ending
        ? hasEnding
          ? endingIndex
          : Math.max(0, endingIndex - 1)
        : pageForAnchor(next, anchor.paragraphIndex, anchor.offset);
    const limit = next.length + (hasEnding ? 1 : 0) - 1;
    const resolved =
      located == null
        ? Math.min(pageRef.current, Math.max(0, limit))
        : Math.min(located, Math.max(0, limit));
    if (resolved !== pageRef.current) onPageChangeRef.current(resolved);
  }, [
    paragraphs,
    formatting,
    fontSize,
    lineHeight,
    fontWeight,
    justify,
    fontEpoch,
    openingKey,
    hasEnding,
    layoutEpoch,
  ]);

  useEffect(() => {
    const endingIndex = pages.length;
    const current = pages[page]?.[0];
    anchorRef.current = {
      ending: page >= endingIndex,
      paragraphIndex: current?.paragraphIndex ?? 0,
      offset: current?.startOffset ?? 0,
    };
  }, [page, pages]);

  useEffect(() => {
    const safe = Math.min(page, total - 1);
    onProgressRef.current?.({
      page: safe,
      total,
      ratio: total <= 1 ? 1 : safe / (total - 1),
    });
  }, [page, total]);

  useEffect(() => {
    if (previousPage.current === page) return;
    setDirection(page > previousPage.current ? 1 : -1);
    previousPage.current = page;
    rememberSelection(null);
    setSelectionReady(false);
    setRects([]);
  }, [page]);

  useEffect(() => {
    if (!suspended) return;
    rememberSelection(null);
    setSelectionReady(false);
    setRects([]);
  }, [suspended]);

  useLayoutEffect(() => {
    if (!selection) {
      setRects((current) => (current.length === 0 ? current : []));
      return;
    }
    const marks = articleRef.current?.querySelectorAll("[data-live-selection]");
    const next =
      marks && marks.length > 0
        ? Array.from(marks).flatMap((mark) => Array.from(mark.getClientRects()))
        : [];
    setRects((current) => (sameRects(current, next) ? current : next));
  }, [selection, safePage, pages]);

  useEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    function onSelectStart(event: Event) {
      const target = event.target;
      if (
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLInputElement
      ) {
        return;
      }
      event.preventDefault();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (suspended) return;
      if (!contentRef.current?.getClientRects().length) return;
      if (
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLInputElement
      ) {
        return;
      }
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      turn(event.key === "ArrowRight" ? 1 : -1);
    }
    node.addEventListener("selectstart", onSelectStart);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      node.removeEventListener("selectstart", onSelectStart);
      window.removeEventListener("keydown", onKeyDown);
      if (longPressTimer.current != null) {
        window.clearTimeout(longPressTimer.current);
      }
    };
  }, [suspended]);

  function clearTimer() {
    if (longPressTimer.current == null) return;
    window.clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
  }

  function turn(delta: number) {
    const limit =
      pagesRef.current.length + (hasEndingRef.current ? 1 : 0) - 1;
    const next = Math.max(0, Math.min(limit, pageRef.current + delta));
    if (next !== pageRef.current) onPageChangeRef.current(next);
  }

  function hitParagraph(x: number, y: number) {
    const article = articleRef.current;
    if (!article) return null;
    const direct = document.elementFromPoint(x, y)?.closest("[data-p]");
    let paragraph =
      direct instanceof HTMLElement && article.contains(direct) ? direct : null;
    if (!paragraph) {
      for (const node of article.querySelectorAll<HTMLElement>("[data-p]")) {
        const rect = node.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          paragraph = node;
          break;
        }
      }
    }
    if (!paragraph) return null;
    const paragraphIndex = Number(paragraph.dataset.p);
    const startOffset = Number(paragraph.dataset.start ?? 0);
    if (!Number.isInteger(paragraphIndex)) return null;
    const local = textOffsetAtPoint(paragraph, x, y);
    if (local == null) return null;
    return {
      paragraphIndex,
      absolute: startOffset + local,
      startOffset,
      endOffset: startOffset + (paragraph.textContent?.length ?? 0),
    };
  }

  function beginSelection(x: number, y: number) {
    const current = gesture.current;
    const hit = hitParagraph(x, y);
    if (!current || !hit) return;
    const word = expandOffsetToWord(
      paragraphs[hit.paragraphIndex] ?? "",
      hit.absolute,
    );
    const start = Math.max(hit.startOffset, word.start);
    const end = Math.min(hit.endOffset, word.end);
    if (end <= start) return;
    current.selecting = true;
    current.paragraphIndex = hit.paragraphIndex;
    current.anchorStart = start;
    current.anchorEnd = end;
    rememberSelection({ paragraphIndex: hit.paragraphIndex, start, end });
    setSelectionReady(false);
  }

  function extendSelection(x: number, y: number) {
    const current = gesture.current;
    if (!current?.selecting) return;
    const hit = hitParagraph(x, y);
    if (!hit || hit.paragraphIndex !== current.paragraphIndex) return;
    const word = expandOffsetToWord(
      paragraphs[hit.paragraphIndex] ?? "",
      hit.absolute,
    );
    const start = Math.max(
      hit.startOffset,
      Math.min(current.anchorStart, word.start),
    );
    const end = Math.min(
      hit.endOffset,
      Math.max(current.anchorEnd, word.end),
    );
    if (end <= start) return;
    rememberSelection({ paragraphIndex: hit.paragraphIndex, start, end });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (suspended || event.button !== 0) return;
    if (isInteractive(event.target)) return;
    clearTimer();
    gesture.current = {
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      t: Date.now(),
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      selecting: false,
      moved: false,
      paged: false,
      anchorStart: 0,
      anchorEnd: 0,
      paragraphIndex: -1,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!onEnding && event.pointerType !== "mouse") {
      longPressTimer.current = window.setTimeout(() => {
        const active = gesture.current;
        if (!active || active.selecting || active.paged) return;
        beginSelection(active.lastX, active.lastY);
      }, HOLD_TO_SELECT_MS);
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId || current.paged) return;
    current.lastX = event.clientX;
    current.lastY = event.clientY;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    const distance = Math.hypot(dx, dy);
    const touch = current.pointerType !== "mouse";
    if (touch ? distance > HOLD_JITTER_PX : distance > 4) current.moved = true;

    if (current.selecting) {
      extendSelection(event.clientX, event.clientY);
      return;
    }

    if (touch) {
      if (Math.abs(dx) >= PAGE_SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
        clearTimer();
        current.paged = true;
        suppressClick.current = true;
        turn(dx < 0 ? 1 : -1);
        return;
      }
      if (distance > HOLD_JITTER_PX) clearTimer();
      return;
    }

    if (onEnding) return;
    if (distance > 5) {
      clearTimer();
      beginSelection(current.x, current.y);
    }
    if (current.selecting) extendSelection(event.clientX, event.clientY);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    clearTimer();
    window.getSelection()?.removeAllRanges();
    const current = gesture.current;
    gesture.current = null;
    if (!current || current.pointerId !== event.pointerId) return;

    if (current.selecting) {
      suppressClick.current = true;
      const next = selectionRef.current
        ? widenSelection(selectionRef.current)
        : null;
      const quote = next
        ? normalizeQuote(
          (paragraphs[next.paragraphIndex] ?? "").slice(next.start, next.end),
        )
        : "";
      if (
        next &&
        quote.length >= MIN_TASTING_QUOTE &&
        quote.length <= MAX_TASTING_QUOTE
      ) {
        rememberSelection(next);
        setSelectionReady(true);
      } else {
        rememberSelection(null);
        setSelectionReady(false);
      }
      return;
    }

    if (current.paged) return;

    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (
      current.pointerType !== "mouse" &&
      Math.abs(dx) >= PAGE_SWIPE_PX &&
      Math.abs(dx) > Math.abs(dy)
    ) {
      suppressClick.current = true;
      turn(dx < 0 ? 1 : -1);
      return;
    }

    if (current.moved || isInteractive(event.target)) return;
    if (selectionReady || selectionRef.current) {
      suppressClick.current = true;
      rememberSelection(null);
      setSelectionReady(false);
      return;
    }

    const bounds = contentRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const x = event.clientX - bounds.left;
    if (x < bounds.width * 0.46) turn(-1);
    else if (x > bounds.width * 0.54) turn(1);
    else onToggleChrome?.();
  }

  function onPointerCancel() {
    clearTimer();
    gesture.current = null;
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function blockNativeMenu(event: SyntheticEvent) {
    if (
      event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLInputElement
    ) {
      return;
    }
    event.preventDefault();
  }

  function widenSelection(next: LiveSelection) {
    const text = paragraphs[next.paragraphIndex] ?? "";
    const slice = (pages[safePage] ?? []).find(
      (item) => item.paragraphIndex === next.paragraphIndex,
    );
    const min = slice?.startOffset ?? 0;
    const max = slice ? slice.startOffset + slice.text.length : text.length;
    let start = Math.max(min, next.start);
    let end = Math.min(max, next.end);
    let guard = 0;
    while (
      normalizeQuote(text.slice(start, end)).length < MIN_TASTING_QUOTE &&
      (start > min || end < max) &&
      guard < 12
    ) {
      guard += 1;
      if (end < max) {
        const word = expandOffsetToWord(text, Math.min(max - 1, end));
        const grown = Math.min(max, Math.max(end + 1, word.end));
        end = grown === end ? Math.min(max, end + 1) : grown;
      } else {
        const word = expandOffsetToWord(text, Math.max(min, start - 1));
        const grown = Math.max(min, Math.min(start - 1, word.start));
        start = grown === start ? Math.max(min, start - 1) : grown;
      }
    }
    return { ...next, start, end };
  }

  function composeFromSelection() {
    const next = selectionRef.current;
    if (!next) return;
    const source = paragraphs[next.paragraphIndex] ?? "";
    const quote = normalizeQuote(source.slice(next.start, next.end));
    if (quote.length < MIN_TASTING_QUOTE || quote.length > MAX_TASTING_QUOTE) return;
    onComposeNote({
      quote,
      paragraphIndex: next.paragraphIndex,
      startOffset: next.start,
      endOffset: next.end,
    });
    rememberSelection(null);
    setSelectionReady(false);
  }

  const topRect = rects.reduce<DOMRect | null>(
    (best, rect) => (!best || rect.top < best.top ? rect : best),
    null,
  );
  const bottom = rects.reduce((value, rect) => Math.max(value, rect.bottom), 0);

  const frameStyle = {
    fontFamily,
    userSelect: "none",
    WebkitUserSelect: "none",
    WebkitTouchCallout: "none",
  } as const;

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 flex-1 flex-col overflow-hidden",
        className,
      )}
      style={frameStyle}
      onContextMenu={blockNativeMenu}
      onCopy={blockNativeMenu}
      onCut={blockNativeMenu}
      onDragStart={blockNativeMenu}
    >
      <div
        ref={contentRef}
        className="tasting-sheet relative min-h-0 flex-1"
        style={{ touchAction: onEnding ? "pan-y" : "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={onClickCapture}
      >
        <div className={cn("h-full overflow-hidden", onEnding && "hidden")}>
          <div
            key={safePage}
            className={cn(
              "h-full overflow-hidden",
              direction > 0 && "animate-in fade-in slide-in-from-right-4 duration-200",
              direction < 0 && "animate-in fade-in slide-in-from-left-4 duration-200",
            )}
          >
            {safePage === 0 && renderOpening ? (
              <div className="flow-root">{renderOpening(true)}</div>
            ) : null}
            <article
              ref={articleRef}
              lang="pt-BR"
              className={cn("hyphens-auto", justify ? "text-justify" : "text-left")}
              style={{
                fontFamily,
                fontSize,
                lineHeight,
                fontWeight,
                overflowWrap: "break-word",
                whiteSpace: "pre-wrap",
              }}
            >
              {slices.map((slice) =>
                paragraphs[slice.paragraphIndex] === "* * *" ? (
                  <p
                    key={`${slice.paragraphIndex}-break`}
                    className="m-0 py-8 text-center indent-0 tracking-[0.45em]"
                    style={{ color: muted }}
                  >
                    * * *
                  </p>
                ) : (
                  <p
                    key={`${slice.paragraphIndex}-${slice.startOffset}`}
                    data-p={slice.paragraphIndex}
                    data-start={slice.startOffset}
                    className={
                      slice.startOffset > 0 ? "m-0 indent-0" : "m-0 indent-[2em]"
                    }
                  >
                    {slice.text.length === 0 ? (
                      <span aria-hidden="true">&nbsp;</span>
                    ) : (
                      <HighlightedParagraph
                        text={slice.text}
                        runs={formatting[slice.paragraphIndex]}
                        paragraphIndex={slice.paragraphIndex}
                        sourceOffset={slice.startOffset}
                        comments={comments}
                        highlightColor={highlightColor}
                        selection={selectionInSlice(selection, slice)}
                        selectionColor={selectionColor}
                        onOpen={onOpenHighlight}
                      />
                    )}
                  </p>
                ),
              )}
            </article>
          </div>
        </div>
        <div
          className={cn(
            "h-full overflow-y-auto overscroll-contain",
            !onEnding && "hidden",
          )}
          data-ending=""
        >
          {ending}
        </div>
      </div>

      <p
        className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[11px] tracking-[0.16em]"
        style={{ color: muted }}
        aria-live="polite"
      >
        {safePage + 1}
        <span className="px-1 opacity-50">/</span>
        {total}
      </p>

      <div
        ref={probeHostRef}
        inert
        aria-hidden
        lang="pt-BR"
        className={cn(
          "pointer-events-none fixed top-0 hyphens-auto",
          justify ? "text-justify" : "text-left",
        )}
        style={{
          left: -20000,
          visibility: "hidden",
          fontFamily,
          fontSize,
          lineHeight,
          fontWeight,
          overflowWrap: "break-word",
          whiteSpace: "pre-wrap",
        }}
      >
        <div ref={openingProbeRef} className="flow-root">
          {renderOpening ? renderOpening(false) : null}
        </div>
        <p ref={paragraphProbeRef} />
      </div>

      {rects.map((rect, index) => (
        <span
          key={`${rect.top}-${rect.left}-${index}`}
          aria-hidden
          className="pointer-events-none fixed z-30 rounded-xs"
          style={{
            top: rect.top,
            left: rect.left,
            width: Math.max(rect.width, 1),
            height: rect.height,
            backgroundColor: selectionColor,
          }}
        />
      ))}

      {selectionReady && topRect ? (
        <ReadingNoteToolbar
          top={topRect.top < 88 ? bottom : topRect.top}
          left={Math.min(
            window.innerWidth - 24,
            Math.max(24, topRect.left + topRect.width / 2),
          )}
          below={topRect.top < 88}
          onNote={composeFromSelection}
        />
      ) : null}
    </div>
  );
}

function paintProbe(probe: HTMLElement, text: string, runs: TastingRun[]) {
  probe.replaceChildren();
  const visible = runs.filter((run) => run.text.length > 0);
  if (visible.length === 0) {
    probe.textContent = text;
    return;
  }
  for (const run of visible) {
    const node = document.createElement("span");
    if (run.bold) node.style.fontWeight = "700";
    if (run.fontSize) node.style.fontSize = run.fontSize;
    node.textContent = run.text;
    probe.append(node);
  }
}

function textBox(node: HTMLElement) {
  const style = window.getComputedStyle(node);
  const padX =
    (Number.parseFloat(style.paddingLeft) || 0) +
    (Number.parseFloat(style.paddingRight) || 0);
  const padY =
    (Number.parseFloat(style.paddingTop) || 0) +
    (Number.parseFloat(style.paddingBottom) || 0);
  return {
    width: Math.max(1, Math.floor(node.clientWidth - padX)),
    height: Math.max(1, Math.floor(node.clientHeight - padY)),
  };
}

function selectionInSlice(
  selection: LiveSelection | null,
  slice: KindleSlice,
) {
  if (!selection || selection.paragraphIndex !== slice.paragraphIndex) return null;
  const start = Math.max(0, selection.start - slice.startOffset);
  const end = Math.min(slice.text.length, selection.end - slice.startOffset);
  if (end <= start) return null;
  return { start, end };
}

function sameRects(current: DOMRect[], next: DOMRect[]) {
  if (current.length !== next.length) return false;
  return current.every(
    (rect, index) =>
      rect.top === next[index]?.top &&
      rect.left === next[index]?.left &&
      rect.width === next[index]?.width &&
      rect.height === next[index]?.height,
  );
}

function isInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("a, button, textarea, input, label, [data-comment]"))
  );
}

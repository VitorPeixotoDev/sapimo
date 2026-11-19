"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import {
  WORD_PAGE_WIDTH,
  measureWordPageCount,
  refreshWordPageMinHeight,
  type WordPageChrome,
} from "@/lib/editor/word-page";
import { formatPageFooter } from "@/lib/editor/page-setup";
import type { ZoomValue } from "@/lib/editor/zoom";

export function WordPageFloats({
  pageCount,
  header = "",
  footerMode = "number",
}: {
  pageCount: number;
  header?: string;
  footerMode?: WordPageChrome["footerMode"];
}) {
  const count = Math.max(1, pageCount);
  return (
    <div
      data-word-pagination="true"
      data-page-header={header}
      data-footer-mode={footerMode}
      aria-hidden
      className="pointer-events-none"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={cn(
            "word-page-break",
            index === 0 && "is-first",
            index === count - 1 && "is-last",
          )}
          contentEditable={false}
          aria-hidden
        >
          <div className="word-page-slot" contentEditable={false} />
          <div className="word-page-breaker" contentEditable={false}>
            <div className="word-page-footer">
              <span className="word-page-number">
                {formatPageFooter(index + 1, count, footerMode)}
              </span>
            </div>
            <div className="word-page-gap" />
            <div className="word-page-header">{header}</div>
          </div>
        </div>
      ))}
      <span className="word-content-probe" />
    </div>
  );
}

export function useWordPageCount(enabled: boolean, syncKey: string) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(1);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;

    let frame = 0;
    let suppressResize = false;
    function apply() {
      if (!root) return;
      const before = root.style.minHeight;
      const next = measureWordPageCount(root);
      refreshWordPageMinHeight(root);
      if (root.style.minHeight !== before) suppressResize = true;
      setPageCount((current) => (current === next ? current : next));
    }
    function update() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        apply();
      });
    }

    apply();
    const observer = new ResizeObserver(() => {
      if (suppressResize) {
        suppressResize = false;
        return;
      }
      update();
    });
    observer.observe(root);
    void document.fonts?.ready.then(update);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [enabled, syncKey]);

  return { rootRef, pageCount };
}

type WordDeskProps = {
  children: ReactNode;
  className?: string;
  pageColor?: string;
  theme?: string;
  pageWidth?: string;
  zoom?: ZoomValue;
};

export function WordDesk({
  children,
  className,
  pageColor,
  theme,
  pageWidth = WORD_PAGE_WIDTH,
  zoom = "fit",
}: WordDeskProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    let frame = 0;
    let watchingInner = false;
    const observer = new ResizeObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        fitToWidth();
      });
    });

    function fitToWidth() {
      if (!outer || !inner) return;
      const available = outer.clientWidth;
      const width = inner.offsetWidth;
      const scale =
        zoom === "fit" ? (width > 0 ? Math.min(1, available / width) : 1) : zoom;
      const zoomed = Math.abs(scale - 1) > 0.001;
      const nextZoom = zoomed ? String(scale) : "";
      if (inner.style.zoom !== nextZoom) inner.style.zoom = nextZoom;
      if (zoomed && !watchingInner) {
        observer.observe(inner);
        watchingInner = true;
      } else if (!zoomed && watchingInner) {
        observer.unobserve(inner);
        watchingInner = false;
      }
      if (!zoomed) {
        setFit((current) =>
          current.scale === 1 && current.height === 0 ? current : { scale: 1, height: 0 },
        );
        return;
      }
      const height = inner.getBoundingClientRect().height;
      setFit((current) =>
        Math.abs(current.scale - scale) < 0.001 && Math.abs(current.height - height) < 1
          ? current
          : { scale, height },
      );
    }

    observer.observe(outer);
    fitToWidth();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [zoom, pageWidth]);

  return (
    <div
      ref={outerRef}
      data-writing-theme={theme}
      className={cn("word-desk w-full px-4 py-8", className)}
      style={
        {
          "--word-page-bg": pageColor,
        } as CSSProperties
      }
    >
      <div style={Math.abs(fit.scale - 1) > 0.001 ? { height: fit.height } : undefined}>
        <div
          ref={innerRef}
          className="mx-auto"
          style={{
            width: pageWidth,
            // zoom keeps hit testing on the glyphs. transform: scale() shifts
            // the caret the browser reports during a drag.
            zoom: Math.abs(fit.scale - 1) > 0.001 ? fit.scale : undefined,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}


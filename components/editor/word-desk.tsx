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
} from "@/lib/editor/word-page";

export function WordPageFloats({ pageCount }: { pageCount: number }) {
  const count = Math.max(1, pageCount);
  return (
    <div data-word-pagination="true" aria-hidden className="pointer-events-none">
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
              <span className="word-page-number">{index + 1}</span>
            </div>
            <div className="word-page-gap" />
            <div className="word-page-header" />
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

    function update() {
      if (!root) return;
      const next = measureWordPageCount(root);
      refreshWordPageMinHeight(root);
      setPageCount((current) => (current === next ? current : next));
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    void document.fonts?.ready.then(update);

    return () => observer.disconnect();
  }, [enabled, pageCount, syncKey]);

  return { rootRef, pageCount };
}

type WordDeskProps = {
  children: ReactNode;
  className?: string;
  pageColor?: string;
  theme?: string;
};

export function WordDesk({ children, className, pageColor, theme }: WordDeskProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    function fitToWidth() {
      if (!outer || !inner) return;
      const available = outer.clientWidth;
      const width = inner.offsetWidth;
      const scale = width > 0 ? Math.min(1, available / width) : 1;
      setFit({ scale, height: inner.offsetHeight * scale });
    }

    fitToWidth();
    const observer = new ResizeObserver(fitToWidth);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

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
      <div style={fit.scale < 0.999 ? { height: fit.height } : undefined}>
        <div
          ref={innerRef}
          className="mx-auto"
          style={{
            width: WORD_PAGE_WIDTH,
            transform: fit.scale < 0.999 ? `scale(${fit.scale})` : undefined,
            transformOrigin: "top center",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}


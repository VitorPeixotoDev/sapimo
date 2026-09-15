"use client";

import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { Lightbulb } from "lucide-react";
import type { TemplateChapterHint } from "@/lib/manuscript/templates";

export function TemplateHintDialog({
  hint,
  onClose,
}: {
  hint: TemplateChapterHint;
  onClose: () => void;
}) {
  const titleId = useId();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
      >
        <p className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          <Lightbulb className="size-3.5" strokeWidth={1.6} />
          Sugestão da estrutura
        </p>
        <h2
          id={titleId}
          className="mt-2 text-2xl font-medium tracking-tight text-ink"
        >
          {hint.heading}
        </h2>
        <p className="mt-1 text-sm text-ink/50">{hint.templateName}</p>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          {hint.suggestion}
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

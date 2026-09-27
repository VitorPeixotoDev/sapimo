"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleHelp } from "lucide-react";

export function ValueHelp({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const noteId = useId();

  useLayoutEffect(() => {
    if (!open) return;

    function place() {
      const button = buttonRef.current;
      const note = noteRef.current;
      if (!button || !note) return;
      const rect = button.getBoundingClientRect();
      const width = note.offsetWidth;
      const height = note.offsetHeight;
      const margin = 8;
      let left = rect.left;
      if (left + width > window.innerWidth - margin) {
        left = Math.max(margin, rect.right - width);
      }
      let top = rect.bottom + 6;
      if (top + height > window.innerHeight - margin) {
        top = Math.max(margin, rect.top - height - 6);
      }
      setBox({ top, left });
    }

    place();
    window.addEventListener("resize", place);
    document.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || noteRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={noteId}
        aria-label={`O que significa ${label}`}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex size-6 items-center justify-center rounded-full text-ink/40 transition hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
      >
        <CircleHelp className="size-3.5" strokeWidth={1.6} />
      </button>
      {open
        ? createPortal(
            <p
              ref={noteRef}
              id={noteId}
              style={{ top: box?.top ?? -9999, left: box?.left ?? 0 }}
              className="fixed z-50 w-52 rounded-2xl border border-ink/10 bg-white p-3 text-left text-xs leading-relaxed text-ink/75 shadow-lg shadow-black/10"
            >
              {text}
            </p>,
            document.body,
          )
        : null}
    </>
  );
}

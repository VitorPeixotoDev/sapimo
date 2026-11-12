"use client";

import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { AlignLeft } from "lucide-react";

export function TastingSynopsisButton({
  bookTitle,
  synopsis,
  publishedAt,
  open,
  onOpen,
  onClose,
}: {
  bookTitle: string;
  synopsis: string;
  publishedAt: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const text = synopsis.trim();

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onOpen();
        }}
        aria-label={
          text
            ? `Sinopse de ${bookTitle}`
            : `Quando ${bookTitle} foi posto em degustação`
        }
        title={text ? "Sinopse" : "Data da degustação"}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/85 text-paper shadow-md shadow-black/25 transition hover:bg-ink"
      >
        <AlignLeft className="size-4" strokeWidth={1.6} />
      </button>
      {open ? (
        <SynopsisModal
          bookTitle={bookTitle}
          synopsis={text}
          publishedAt={publishedAt}
          onClose={onClose}
        />
      ) : null}
    </>
  );
}

function SynopsisModal({
  bookTitle,
  synopsis,
  publishedAt,
  onClose,
}: {
  bookTitle: string;
  synopsis: string;
  publishedAt: string;
  onClose: () => void;
}) {
  const titleId = useId();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-white/50 bg-white/90 p-6 shadow-xl shadow-black/10 backdrop-blur-lg"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          {synopsis ? "Sinopse" : "Degustação"}
        </p>
        <h2 id={titleId} className="mt-2 text-xl font-medium tracking-tight text-ink">
          {bookTitle}
        </h2>
        {synopsis ? (
          <>
            <p className="mt-2 text-sm text-ink/55">{formatTastingPublishedAt(publishedAt)}</p>
            <p className="mt-4 text-sm leading-relaxed text-ink/80">{synopsis}</p>
          </>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-ink/80">
            {formatTastingPublishedAt(publishedAt, true)}
          </p>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
        >
          Fechar
        </button>
      </div>
    </div>,
    document.body,
  );
}

function formatTastingPublishedAt(value: string, withTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Data de degustação indisponível.";
  const formatted = new Intl.DateTimeFormat(
    "pt-BR",
    withTime ? { dateStyle: "long", timeStyle: "short" } : { dateStyle: "long" },
  ).format(date);
  return `Posto em degustação em ${formatted}.`;
}

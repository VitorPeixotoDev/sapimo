"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Trash2 } from "lucide-react";
import type { DocumentListItem } from "@/lib/documents/types";

export function OriginalCard({
  document: doc,
  deleting,
  disabled,
  onDelete,
}: {
  document: DocumentListItem;
  deleting: boolean;
  disabled: boolean;
  onDelete: (doc: DocumentListItem) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <article className="relative h-full rounded-3xl border border-white/50 bg-white/50 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70">
      <Link
        href={`/editor/${doc.id}`}
        className="flex h-full flex-col p-5 pr-14"
      >
        <span className="text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
          Original
        </span>
        <span className="mt-1.5 truncate text-lg font-medium tracking-tight text-ink">
          {doc.title}
        </span>
        <time
          className="mt-2 text-sm text-ink/60"
          dateTime={doc.updatedAt}
        >
          {formatUpdatedAt(doc.updatedAt)}
        </time>
        <span className="mt-5 block h-1 w-10 rounded-full bg-ink/20" />
      </Link>

      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={disabled}
        aria-label={`Excluir ${doc.title}`}
        className="absolute top-3.5 right-3.5 inline-flex size-10 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-rose-700 disabled:opacity-50"
      >
        {deleting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Trash2 className="size-4" strokeWidth={1.6} />
        )}
      </button>

      {confirming ? (
        <DeleteConfirmDialog
          title={doc.title}
          pending={deleting}
          onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            await onDelete(doc);
            setConfirming(false);
          }}
        />
      ) : null}
    </article>
  );
}

function DeleteConfirmDialog({
  title,
  pending,
  onCancel,
  onConfirm,
}: {
  title: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const titleId = useId();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onCancel();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, pending]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Originais
        </p>
        <h2
          id={titleId}
          className="mt-2 text-2xl font-medium tracking-tight text-ink"
        >
          Excluir este original?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          “{title}” será apagado de forma permanente. Essa ação não pode ser
          desfeita.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={pending}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
          >
            {pending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Excluindo…
              </span>
            ) : (
              "Excluir"
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

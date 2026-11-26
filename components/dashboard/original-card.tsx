"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightLeft, Loader2, Trash2, createLucideIcon } from "lucide-react";
import { NoticeBadge } from "@/components/dashboard/notice-badge";
import { DRAWER_ICONS } from "@/components/documents/drawer-icons";
import { DOCUMENT_STATUS_OPTIONS, type DocumentStatus } from "@/lib/documents/status";
import type { DocumentListItem } from "@/lib/documents/types";
import { cn } from "@/lib/utils";
import { getDocumentWordCount } from "@/src/actions/documents";

const DELETE_NAME_CONFIRM_ABOVE = 500;

const FolderUsers = createLucideIcon("folder-users", [
  [
    "path",
    {
      d: "M5.254 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2V9.255",
    },
  ],
  ["circle", { cx: "13", cy: "15", r: "3" }],
  ["path", { d: "M17 22a4 4 0 0 0-8 0" }],
  [
    "path",
    {
      d: "M22 22A4 4 0 0 0 20.24 18.686 1 1 0 0 1 20.1 17.143 3 3 0 0 0 19.5 12.402",
    },
  ],
]);

export function OriginalCard({
  document: doc,
  deleting,
  moving,
  disabled,
  betaPick,
  betaCommentCount = 0,
  onDelete,
  onMove,
  onBetaPick,
}: {
  document: DocumentListItem;
  deleting: boolean;
  moving?: boolean;
  disabled: boolean;
  betaPick?: boolean;
  betaCommentCount?: number;
  onDelete: (doc: DocumentListItem) => Promise<void>;
  onMove?: (doc: DocumentListItem, status: DocumentStatus) => Promise<void>;
  onBetaPick?: (doc: DocumentListItem) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);

  return (
    <article
      className={cn(
        "relative h-full rounded-3xl border border-white/50 bg-white/50 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70",
        betaPick && "border-ink/30 ring-1 ring-ink/15",
        moveOpen && "z-20",
      )}
    >
      {betaPick ? (
        <button
          type="button"
          onClick={() => onBetaPick?.(doc)}
          className={cn(
            "flex h-full w-full flex-col p-5 text-left",
            onMove ? "pr-40" : "pr-28",
          )}
        >
          <CardBody doc={doc} betaPick />
        </button>
      ) : (
      <Link
        href={`/editor/${doc.id}`}
        className={cn("flex h-full flex-col p-5", onMove ? "pr-40" : "pr-28")}
      >
        <CardBody doc={doc} />
      </Link>
      )}

      <div className="absolute top-3.5 right-3.5 flex items-start gap-3">
        <Link
          href={`/editor/${doc.id}?ofensiva=1`}
          aria-label={betaCommentsLabel(doc.title, betaCommentCount)}
          className="relative inline-flex size-10 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-ink"
        >
          <FolderUsers className="size-4" strokeWidth={1.6} />
          {betaCommentCount > 0 ? (
            <span aria-hidden className="absolute -top-1.5 -right-1.5">
              <NoticeBadge count={betaCommentCount} className="ml-0" />
            </span>
          ) : null}
        </Link>
        {onMove ? (
          <MoveTextMenu
            title={doc.title}
            current={doc.status}
            disabled={disabled}
            pending={Boolean(moving)}
            onOpenChange={setMoveOpen}
            onMove={(status) => onMove(doc, status)}
          />
        ) : null}
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={disabled}
          aria-label={`Excluir ${doc.title}`}
          className="inline-flex size-10 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-rose-700 disabled:opacity-50"
        >
          {deleting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Trash2 className="size-4" strokeWidth={1.6} />
          )}
        </button>
      </div>

      {confirming ? (
        <DeleteConfirmDialog
          documentId={doc.id}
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

function CardBody({
  doc,
  betaPick = false,
}: {
  doc: DocumentListItem;
  betaPick?: boolean;
}) {
  return (
    <>
      <span className="text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
        {betaPick ? "Toque para escolher" : "Original"}
      </span>
      <span className="mt-1.5 truncate text-lg font-medium tracking-tight text-ink">
        {doc.title}
      </span>
      <time className="mt-2 text-sm text-ink/60" dateTime={doc.updatedAt}>
        {formatUpdatedAt(doc.updatedAt)}
      </time>
      <span className="mt-5 block h-1 w-10 rounded-full bg-ink/20" />
    </>
  );
}

function MoveTextMenu({
  title,
  current,
  disabled,
  pending,
  onOpenChange,
  onMove,
}: {
  title: string;
  current: DocumentStatus;
  disabled: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onMove: (status: DocumentStatus) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  function setMenu(next: boolean) {
    setOpen(next);
    onOpenChange(next);
  }
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const destinations = DOCUMENT_STATUS_OPTIONS.filter((option) => option.id !== current);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setMenu(false);
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={`Mover ${title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => setMenu(!open)}
        className="inline-flex size-10 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-ink disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ArrowRightLeft className="size-4" strokeWidth={1.6} />
        )}
      </button>
      {open ? (
        <ul
          id={listId}
          role="menu"
          aria-label={`Mover ${title}`}
          className="absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-white/60 bg-white/95 p-1.5 shadow-lg shadow-black/10 backdrop-blur-md"
        >
          {destinations.map((option) => {
            const Icon = DRAWER_ICONS[option.id];
            return (
              <li key={option.id}>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    void onMove(option.id);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-ink transition hover:bg-ink/5"
                >
                  <Icon className="size-4 shrink-0 text-ink/70" strokeWidth={1.5} />
                  <span>{option.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function DeleteConfirmDialog({
  documentId,
  title,
  pending,
  onCancel,
  onConfirm,
}: {
  documentId: string;
  title: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [words, setWords] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [typed, setTyped] = useState("");
  const requiresName =
    checked && (words == null || words > DELETE_NAME_CONFIRM_ABOVE);
  const nameMatches = typed === title;
  const canConfirm = checked && !pending && (!requiresName || nameMatches);

  useEffect(() => {
    let cancelled = false;

    void getDocumentWordCount(documentId)
      .then((result) => {
        if (!cancelled) setWords(result.words);
      })
      .catch(() => {
        if (!cancelled) setWords(null);
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  useEffect(() => {
    if (!requiresName) return;
    inputRef.current?.focus();
  }, [requiresName]);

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
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-rose-200/80 bg-white/80 p-6 shadow-xl shadow-rose-950/10 backdrop-blur-lg sm:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canConfirm) return;
          void onConfirm();
        }}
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
        <p className="mt-2 text-sm leading-relaxed text-rose-950/75">
          “{title}” será apagado de forma permanente. Essa ação não pode ser
          desfeita.
        </p>
        {requiresName ? (
          <div className="mt-4">
            <p className="text-sm leading-relaxed text-ink/65">
              {words == null
                ? "Não foi possível contar as palavras. "
                : `Este original tem ${words.toLocaleString("pt-BR")} palavras. `}
              Para confirmar, digite{" "}
              <span className="font-medium text-ink">{title}</span> abaixo.
            </p>
            <input
              ref={inputRef}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              disabled={pending}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label={`Digite ${title} para confirmar a exclusão`}
              className="mt-3 h-11 w-full rounded-2xl border border-white/50 bg-white/50 px-3 text-sm text-ink shadow-sm shadow-black/5 outline-none placeholder:text-ink/40 focus:bg-white/70"
            />
          </div>
        ) : null}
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
            type="submit"
            disabled={!canConfirm}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-rose-800 px-5 text-sm font-medium text-white shadow-lg shadow-rose-950/20 transition hover:bg-rose-900 disabled:opacity-50"
          >
            {pending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Excluindo…
              </span>
            ) : checked ? (
              "Excluir"
            ) : (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Contando…
              </span>
            )}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

function betaCommentsLabel(title: string, count: number) {
  const comments =
    count === 1
      ? "1 comentário de leitor beta"
      : `${count.toLocaleString("pt-BR")} comentários de leitores beta`;
  return count > 0
    ? `${comments} em ${title}. Abrir as devolutivas.`
    : `Comentários de leitores beta em ${title}. Abrir as devolutivas.`;
}

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

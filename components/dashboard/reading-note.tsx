"use client";

import { useEffect, useState } from "react";
import { Loader2, NotebookPen } from "lucide-react";
import { ProfileLink } from "@/components/dashboard/profile-link";
import { sliceTastingRuns, type TastingRun } from "@/lib/tasting/content";
import {
  highlightsForParagraph,
  splitHighlightedText,
  type QuoteAnchor,
} from "@/lib/tasting/highlights";
import {
  MAX_TASTING_FINAL_COMMENT,
  MAX_TASTING_PASSAGE_COMMENT,
} from "@/lib/tasting/constants";
import type { TastingComment } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

export const tastingCommentFieldClass =
  "w-full select-text rounded-2xl border border-current/10 bg-white/40 px-4 py-4 text-xl leading-8 outline-none placeholder:text-current/40 focus:border-current/25 md:border-white/50 md:bg-white/70 md:text-ink md:placeholder:text-ink/40 md:focus:border-ink/25 md:focus:ring-1 md:focus:ring-ink/15";

export function HighlightedParagraph({
  text,
  runs,
  paragraphIndex,
  sourceOffset = 0,
  comments,
  highlightColor,
  selection,
  selectionColor,
  onOpen,
}: {
  text: string;
  runs?: TastingRun[];
  paragraphIndex: number;
  sourceOffset?: number;
  comments: TastingComment[];
  highlightColor: string;
  selection?: { start: number; end: number } | null;
  selectionColor?: string;
  onOpen: (id: string) => void;
}) {
  const parts = mergeRuns(
    sliceTastingRuns(runs ?? [], sourceOffset, text.length),
    paintSelection(
      splitHighlightedText(
        text,
        highlightsForParagraph(comments, paragraphIndex, text, sourceOffset),
      ),
      selection,
    ),
  );

  return (
    <>
      {parts.map((part, index) => {
        const style = {
          fontWeight: part.bold ? 700 : undefined,
          fontSize: part.fontSize ?? undefined,
          backgroundColor: part.selected
            ? (selectionColor ?? "rgba(64, 112, 214, 0.28)")
            : undefined,
        };
        const marked = part.selected ? (
          <span data-live-selection="" className="rounded-xs text-inherit" style={style}>
            {part.text}
          </span>
        ) : (
          <span style={style}>{part.text}</span>
        );

        return part.id ? (
          <mark
            key={`${part.id}-${index}`}
            data-comment={part.id}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onOpen(part.id!);
            }}
            className="cursor-pointer rounded-xs text-inherit"
            style={{
              backgroundColor: part.selected ? undefined : highlightColor,
              fontWeight: part.bold ? 700 : undefined,
              fontSize: part.fontSize ?? undefined,
            }}
          >
            {marked}
          </mark>
        ) : (
          <span key={`t-${index}`} style={style}>
            {part.selected ? marked : part.text}
          </span>
        );
      })}
    </>
  );
}

function mergeRuns(
  runs: TastingRun[],
  parts: { text: string; id?: string; selected: boolean }[],
) {
  const styled: {
    text: string;
    id?: string;
    selected: boolean;
    bold: boolean;
    fontSize: string | null;
  }[] = [];
  const source = runs.length > 0 ? runs : [{ text: parts.map((part) => part.text).join(""), bold: false, fontSize: null }];
  let runIndex = 0;
  let runCursor = 0;
  for (const part of parts) {
    let left = part.text;
    while (left.length > 0) {
      const run = source[runIndex];
      if (!run) {
        styled.push({
          text: left,
          id: part.id,
          selected: part.selected,
          bold: false,
          fontSize: null,
        });
        break;
      }
      const available = run.text.length - runCursor;
      if (available <= 0) {
        runIndex += 1;
        runCursor = 0;
        continue;
      }
      const take = Math.min(available, left.length);
      styled.push({
        text: left.slice(0, take),
        id: part.id,
        selected: part.selected,
        bold: run.bold,
        fontSize: run.fontSize,
      });
      left = left.slice(take);
      runCursor += take;
      if (runCursor >= run.text.length) {
        runIndex += 1;
        runCursor = 0;
      }
    }
  }
  return styled;
}

function paintSelection(
  parts: { text: string; id?: string }[],
  selection?: { start: number; end: number } | null,
) {
  if (!selection || selection.end <= selection.start) {
    return parts.map((part) => ({ ...part, selected: false }));
  }

  const painted: { text: string; id?: string; selected: boolean }[] = [];
  let cursor = 0;
  for (const part of parts) {
    const partStart = cursor;
    const partEnd = cursor + part.text.length;
    cursor = partEnd;
    const from = Math.max(partStart, selection.start);
    const to = Math.min(partEnd, selection.end);
    if (to <= from) {
      painted.push({ ...part, selected: false });
      continue;
    }
    const localFrom = from - partStart;
    const localTo = to - partStart;
    if (localFrom > 0) {
      painted.push({
        text: part.text.slice(0, localFrom),
        id: part.id,
        selected: false,
      });
    }
    painted.push({
      text: part.text.slice(localFrom, localTo),
      id: part.id,
      selected: true,
    });
    if (localTo < part.text.length) {
      painted.push({
        text: part.text.slice(localTo),
        id: part.id,
        selected: false,
      });
    }
  }
  return painted;
}

export function ReadingNoteToolbar({
  top,
  left,
  below,
  onNote,
}: {
  top: number;
  left: number;
  below?: boolean;
  onNote: () => void;
}) {
  return (
    <div
      className="pointer-events-none fixed z-40"
      style={{
        top,
        left,
        transform: below
          ? "translate(-50%, 10px)"
          : "translate(-50%, calc(-100% - 10px))",
      }}
    >
      <div
        className={cn(
          "pointer-events-auto flex flex-col items-center",
          below && "flex-col-reverse",
        )}
      >
        <div className="flex items-center rounded-full bg-[#1c1c1e] px-1.5 py-1 shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onTouchStart={(event) => event.preventDefault()}
            onClick={onNote}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium text-white"
          >
            <NotebookPen className="size-4" strokeWidth={1.7} />
            Comentar
          </button>
        </div>
        <span
          aria-hidden
          className="size-2 rotate-45 bg-[#1c1c1e]"
          style={{ marginTop: below ? undefined : -4, marginBottom: below ? -4 : undefined }}
        />
      </div>
    </div>
  );
}

export function ReadingNoteComposer({
  quote,
  draft,
  error,
  pending,
  foreground,
  muted,
  onDraftChange,
  onSubmit,
  onClose,
}: {
  quote: string;
  draft: string;
  error?: string;
  pending: boolean;
  foreground: string;
  muted: string;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <blockquote
        className="mb-4 border-l-4 pl-3 text-[15px] leading-relaxed italic"
        style={{ borderColor: "#e3c56b", color: foreground }}
      >
        {quote}
      </blockquote>
      <label className="sr-only" htmlFor="tasting-passage-note">
        Escrever nota
      </label>
      <textarea
        id="tasting-passage-note"
        value={draft}
        onChange={(event) => onDraftChange(event.target.value)}
        rows={4}
        maxLength={MAX_TASTING_PASSAGE_COMMENT}
        autoFocus
        placeholder="Escreva uma nota sobre este trecho"
        className={tastingCommentFieldClass}
        style={{ userSelect: "text", WebkitUserSelect: "text" }}
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="text-sm"
          style={{ color: muted }}
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 min-w-24 items-center justify-center rounded-full bg-[#1c1c1e] px-5 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : "Salvar"}
        </button>
      </div>
      {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
    </form>
  );
}

export function ReadingNoteCard({
  comment,
  muted,
  prominent = false,
  onSave,
  onDelete,
}: {
  comment: TastingComment;
  muted: string;
  prominent?: boolean;
  onSave?: (
    body: string,
  ) => Promise<{ ok: true; body: string } | { ok: false; error: string }>;
  onDelete?: () => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [draft, setDraft] = useState(comment.body);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState<"save" | "delete" | null>(null);
  const canManage = comment.own && Boolean(onSave) && Boolean(onDelete);
  const maxLength = comment.quote
    ? MAX_TASTING_PASSAGE_COMMENT
    : MAX_TASTING_FINAL_COMMENT;

  useEffect(() => {
    if (!editing) setDraft(comment.body);
  }, [comment.body, editing]);

  async function save() {
    if (!onSave) return;
    setPending("save");
    setError(undefined);
    const result = await onSave(draft);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDraft(result.body);
    setEditing(false);
  }

  async function remove() {
    if (!onDelete) return;
    setPending("delete");
    setError(undefined);
    const result = await onDelete();
    setPending(null);
    if (!result.ok) setError(result.error);
  }

  return (
    <li
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      {comment.quote ? (
        <blockquote
          className={cn(
            "border-l-4 pl-3 leading-relaxed italic",
            prominent ? "text-lg" : "text-[13px]",
          )}
          style={{ borderColor: "#e3c56b", color: muted }}
        >
          {comment.quote}
        </blockquote>
      ) : null}
      <ProfileLink
        userId={comment.userId}
        name={comment.authorName}
        image={comment.authorImage}
        author={comment.isAuthor}
        className={comment.quote ? "mt-2" : undefined}
      />
      {editing ? (
        <form
          className="mt-2"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="sr-only" htmlFor={`tasting-comment-${comment.id}`}>
            Editar comentário
          </label>
          <textarea
            id={`tasting-comment-${comment.id}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={4}
            maxLength={maxLength}
            className={tastingCommentFieldClass}
            style={{ userSelect: "text", WebkitUserSelect: "text" }}
          />
          <div className="mt-2 flex items-center justify-end gap-3 text-sm">
            <button
              type="button"
              onClick={() => {
                setDraft(comment.body);
                setError(undefined);
                setEditing(false);
              }}
              style={{ color: muted }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending !== null}
              className="inline-flex h-9 items-center justify-center rounded-full bg-[#1c1c1e] px-4 text-sm font-medium text-white disabled:opacity-50"
            >
              {pending === "save" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Salvar"
              )}
            </button>
          </div>
        </form>
      ) : (
        <p
          className={cn(
            "mt-1 leading-relaxed whitespace-pre-wrap break-words opacity-80",
            prominent ? "text-lg" : "text-sm",
          )}
        >
          {comment.body}
        </p>
      )}
      {canManage && !editing ? (
        confirming ? (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px]">
            <span style={{ color: muted }}>Excluir este comentário?</span>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              style={{ color: muted }}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void remove()}
              disabled={pending === "delete"}
              className="font-medium"
            >
              {pending === "delete" ? "Excluindo…" : "Excluir"}
            </button>
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-3 text-[12px]" style={{ color: muted }}>
            <button
              type="button"
              onClick={() => {
                setConfirming(false);
                setError(undefined);
                setEditing(true);
              }}
              className="underline-offset-2 hover:underline"
            >
              Editar
            </button>
            <button
              type="button"
              onClick={() => {
                setError(undefined);
                setConfirming(true);
              }}
              className="underline-offset-2 hover:underline"
            >
              Excluir
            </button>
          </div>
        )
      ) : null}
      {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
    </li>
  );
}

export type PendingNote = QuoteAnchor;

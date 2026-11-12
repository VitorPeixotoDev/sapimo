"use client";

import { Loader2, NotebookPen } from "lucide-react";
import { ProfileLink } from "@/components/dashboard/profile-link";
import { sliceTastingRuns, type TastingRun } from "@/lib/tasting/content";
import {
  highlightsForParagraph,
  splitHighlightedText,
  type QuoteAnchor,
} from "@/lib/tasting/highlights";
import { MAX_TASTING_COMMENT } from "@/lib/tasting/constants";
import type { TastingComment } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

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
  panelBackground,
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
  panelBackground: string;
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
        maxLength={MAX_TASTING_COMMENT}
        autoFocus
        placeholder="Escreva uma nota sobre este trecho"
        className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
        style={{
          backgroundColor: panelBackground,
          color: foreground,
        }}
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
}: {
  comment: TastingComment;
  muted: string;
  prominent?: boolean;
}) {
  return (
    <li>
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
      <p
        className={cn(
          "mt-1 leading-relaxed opacity-80",
          prominent ? "text-lg" : "text-sm",
        )}
      >
        {comment.body}
      </p>
    </li>
  );
}

export type PendingNote = QuoteAnchor;

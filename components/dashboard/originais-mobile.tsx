"use client";

import { Loader2, Plus, Users } from "lucide-react";
import { Gaveteiro } from "@/components/dashboard/gaveteiro";
import { WritingActivityMobile } from "@/components/dashboard/writing-activity-mobile";
import type { DocumentListItem } from "@/lib/documents/types";
import { NOTES_DRAWER_ID, type NoteListItem } from "@/lib/notes/types";

export function OriginaisMobile({
  documents,
  notes,
  dailyWords,
  isCreating,
  isImporting,
  pendingId,
  initialDrawer,
  betaPick,
  betaCommentCounts = {},
  onToggleBetaPick,
  onBetaPick,
  onOpenPicker,
  onDelete,
  onDeleteNote,
}: {
  documents: DocumentListItem[];
  notes: NoteListItem[];
  dailyWords: { date: string; words: number }[];
  isCreating: boolean;
  isImporting: boolean;
  pendingId: string | null;
  initialDrawer?: typeof NOTES_DRAWER_ID;
  betaPick: boolean;
  betaCommentCounts?: Record<string, number>;
  onToggleBetaPick: () => void;
  onBetaPick: (doc: DocumentListItem) => void;
  onOpenPicker: () => void;
  onDelete: (doc: DocumentListItem) => Promise<void>;
  onDeleteNote: (note: NoteListItem) => Promise<void>;
}) {
  return (
    <div className="flex flex-col md:hidden">
      <div className="flex flex-col gap-8 px-4 pt-2">
        <WritingActivityMobile records={dailyWords} />

        <section className="flex flex-col">
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Originais
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">
            Os seus textos, só seus
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">
            {betaPick
              ? "Escolha o card do texto. Depois você libera a obra inteira ou só os capítulos para os leitores beta."
              : "Rascunhos e obras em andamento. Nada daqui aparece na estante de outra pessoa."}
          </p>
          <button
            type="button"
            aria-pressed={betaPick}
            onClick={onToggleBetaPick}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/50 bg-white/70 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5"
          >
            <Users className="size-4" strokeWidth={1.6} />
            {betaPick ? "Cancelar escolha" : "Leitores beta"}
          </button>
          <button
            type="button"
            onClick={onOpenPicker}
            disabled={isCreating}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition active:opacity-90 disabled:opacity-50"
          >
            {isCreating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" strokeWidth={1.6} />
            )}
            Novo original
          </button>

          {isImporting ? (
            <p className="mt-6 text-sm text-ink/60">Sincronizando textos locais…</p>
          ) : null}
          <div className="mt-6">
            <Gaveteiro
              documents={documents}
              notes={notes}
              pendingId={pendingId}
              initialDrawer={initialDrawer}
              betaPick={betaPick}
              betaCommentCounts={betaCommentCounts}
              onBetaPick={onBetaPick}
              onDelete={onDelete}
              onDeleteNote={onDeleteNote}
            />
          </div>
        </section>

        <div
          aria-hidden
          className="h-[calc(8.5rem+env(safe-area-inset-bottom))] w-full shrink-0"
        />
      </div>
    </div>
  );
}

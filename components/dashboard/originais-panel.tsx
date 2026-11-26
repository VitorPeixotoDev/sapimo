"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2, Plus, Users } from "lucide-react";
import { BetaManuscriptDialog } from "@/components/dashboard/beta-manuscript-dialog";
import { Gaveteiro } from "@/components/dashboard/gaveteiro";
import { OriginaisMobile } from "@/components/dashboard/originais-mobile";
import { SectionFrame } from "@/components/dashboard/section-frame";
import {
  TemplatePickerDialog,
  type OriginalStartMode,
  type OriginalWriteLayout,
} from "@/components/dashboard/template-picker-dialog";
import { WritingHeatmap } from "@/components/dashboard/writing-heatmap";
import { clearLocalDocuments, listLocalDocuments } from "@/lib/db";
import type { DocumentListItem } from "@/lib/documents/types";
import { NOTES_DRAWER_ID, type NoteListItem } from "@/lib/notes/types";
import { deleteOwnedNote } from "@/src/actions/notes";
import { localDateKey, listDailyWords } from "@/lib/writing-activity";
import {
  createOwnedDocument,
  deleteOwnedDocument,
  importOwnedDocuments,
} from "@/src/actions/documents";
import { importOwnedDailyWords } from "@/src/actions/writing";

export function OriginaisPanel({
  documents,
  notes,
  dailyWords,
  initialDrawer,
  betaCommentCounts = {},
}: {
  documents: DocumentListItem[];
  notes: NoteListItem[];
  dailyWords: { date: string; words: number }[];
  initialDrawer?: typeof NOTES_DRAWER_ID;
  betaCommentCounts?: Record<string, number>;
}) {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [pendingMode, setPendingMode] = useState<OriginalStartMode | null>(null);
  const [pendingLayout, setPendingLayout] = useState<OriginalWriteLayout | null>(
    null,
  );
  const [createError, setCreateError] = useState<string>();
  const [isImporting, setIsImporting] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [betaPick, setBetaPick] = useState(false);
  const [betaDoc, setBetaDoc] = useState<DocumentListItem | null>(null);
  const importStarted = useRef(false);

  useEffect(() => {
    if (importStarted.current) return;
    importStarted.current = true;

    void (async () => {
      const locals = await listLocalDocuments();
      if (locals.length === 0) return;

      setIsImporting(true);
      try {
        await importOwnedDocuments(
          locals.map((doc) => ({
            id: doc.id,
            title: doc.title,
            content: doc.content,
            updatedAt:
              doc.updatedAt instanceof Date
                ? doc.updatedAt.toISOString()
                : new Date(doc.updatedAt).toISOString(),
          })),
        );
        await clearLocalDocuments();
        router.refresh();
      } finally {
        setIsImporting(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    void (async () => {
      const locals = await listDailyWords();
      const today = localDateKey();
      const serverByDate = new Map(
        dailyWords.map((record) => [record.date, record.words]),
      );
      const pending = locals.filter((record) => {
        if (record.date === today || record.words <= 0) return false;
        return (serverByDate.get(record.date) ?? 0) < record.words;
      });
      if (pending.length === 0) return;
      const { imported } = await importOwnedDailyWords(pending, today);
      if (imported > 0) router.refresh();
    })();
  }, [dailyWords, router]);

  function handleOpenPicker() {
    if (isCreating) return;
    setCreateError(undefined);
    setPickerOpen(true);
  }

  async function handleCreateFromTemplate(
    templateId: string,
    mode: OriginalStartMode,
    layout: OriginalWriteLayout = "prestructured",
    title = "",
  ) {
    setIsCreating(true);
    setPendingTemplateId(templateId);
    setPendingMode(mode);
    setPendingLayout(mode === "write" ? layout : "prestructured");
    setCreateError(undefined);
    try {
      const { id } = await createOwnedDocument(
        templateId,
        mode === "write" ? layout : "prestructured",
        title,
      );
      router.push(mode === "plot" ? `/editor/${id}/trama` : `/editor/${id}`);
    } catch {
      setCreateError("Não foi possível criar o original. Tente de novo.");
      setIsCreating(false);
      setPendingTemplateId(null);
      setPendingMode(null);
      setPendingLayout(null);
    }
  }

  async function handleDelete(doc: DocumentListItem) {
    setPendingId(doc.id);
    try {
      const { ok } = await deleteOwnedDocument(doc.id);
      if (ok) router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  async function handleDeleteNote(note: NoteListItem) {
    setPendingId(note.id);
    try {
      const { ok } = await deleteOwnedNote(note.id);
      if (ok) router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
    <div className="hidden min-h-0 flex-1 flex-col md:flex">
      <WritingHeatmap records={dailyWords} />
      <div className="mt-8 flex min-h-0 flex-1 flex-col">
    <SectionFrame
      kicker="Originais"
      title="Os seus textos, só seus"
      subtitle={
        betaPick
          ? "Escolha o card do texto. Depois você libera a obra inteira ou só os capítulos para os leitores beta."
          : "Rascunhos e obras em andamento. Nada daqui aparece na estante de outra pessoa."
      }
      action={
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          aria-pressed={betaPick}
          onClick={() => setBetaPick((current) => !current)}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/50 bg-white/70 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white"
        >
          <Users className="size-4" strokeWidth={1.6} />
          {betaPick ? "Cancelar escolha" : "Leitores beta"}
        </button>
        <button
          type="button"
          onClick={handleOpenPicker}
          disabled={isCreating}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
        >
          {isCreating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" strokeWidth={1.6} />
          )}
          Novo original
        </button>
        </div>
      }
    >
      {isImporting ? (
        <p className="mb-4 text-sm text-ink/60">Sincronizando textos locais…</p>
      ) : null}
      <div className="pb-28">
        <Gaveteiro
          documents={documents}
          notes={notes}
          pendingId={pendingId}
          initialDrawer={initialDrawer}
          betaPick={betaPick}
          betaCommentCounts={betaCommentCounts}
          onBetaPick={setBetaDoc}
          onDelete={handleDelete}
          onDeleteNote={handleDeleteNote}
        />
      </div>
    </SectionFrame>
      </div>
    </div>
      <OriginaisMobile
        documents={documents}
        dailyWords={dailyWords}
        isCreating={isCreating}
        isImporting={isImporting}
        notes={notes}
        initialDrawer={initialDrawer}
        pendingId={pendingId}
        betaPick={betaPick}
        betaCommentCounts={betaCommentCounts}
        onToggleBetaPick={() => setBetaPick((current) => !current)}
        onBetaPick={setBetaDoc}
        onOpenPicker={handleOpenPicker}
        onDelete={handleDelete}
        onDeleteNote={handleDeleteNote}
      />
      {betaDoc ? (
        <BetaManuscriptDialog
          manuscriptId={betaDoc.id}
          title={betaDoc.title}
          onClose={() => setBetaDoc(null)}
        />
      ) : null}
      {pickerOpen ? (
        <TemplatePickerDialog
          pendingId={pendingTemplateId}
          pendingMode={pendingMode}
          pendingLayout={pendingLayout}
          error={createError}
          onCancel={() => {
            if (isCreating) return;
            setPickerOpen(false);
            setCreateError(undefined);
          }}
          onSelect={(templateId, mode, layout, title) => {
            void handleCreateFromTemplate(templateId, mode, layout, title);
          }}
        />
      ) : null}
    </>
  );
}

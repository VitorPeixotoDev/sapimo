"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FileText, Loader2, Plus } from "lucide-react";
import { OriginalCard } from "@/components/dashboard/original-card";
import { OriginaisMobile } from "@/components/dashboard/originais-mobile";
import { SectionFrame } from "@/components/dashboard/section-frame";
import {
  TemplatePickerDialog,
  type OriginalStartMode,
  type OriginalWriteLayout,
} from "@/components/dashboard/template-picker-dialog";
import { WritingHeatmap } from "@/components/dashboard/writing-heatmap";
import type { AuthUser } from "@/lib/auth/types";
import { clearLocalDocuments, listLocalDocuments } from "@/lib/db";
import type { DocumentListItem } from "@/lib/documents/types";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { localDateKey, listDailyWords } from "@/lib/writing-activity";
import {
  createOwnedDocument,
  deleteOwnedDocument,
  importOwnedDocuments,
} from "@/src/actions/documents";
import { importOwnedDailyWords } from "@/src/actions/writing";

export function OriginaisPanel({
  user,
  preferences,
  documents,
  dailyWords,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  documents: DocumentListItem[];
  dailyWords: { date: string; words: number }[];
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

  return (
    <>
    <div className="hidden min-h-0 flex-1 flex-col md:flex">
      <WritingHeatmap records={dailyWords} />
      <div className="mt-8 flex min-h-0 flex-1 flex-col">
    <SectionFrame
      kicker="Originais"
      title="Os seus textos, só seus"
      subtitle="Rascunhos e obras em andamento. Nada daqui aparece na estante de outra pessoa."
      action={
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
      }
    >
      {isImporting ? (
        <p className="text-sm text-ink/60">Sincronizando textos locais…</p>
      ) : documents.length === 0 ? (
        <div className="mb-28 flex flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/50 px-6 py-20 text-center shadow-sm shadow-black/5 backdrop-blur-md">
          <FileText className="size-8 text-ink/35" strokeWidth={1.4} />
          <p className="mt-4 text-base font-medium text-ink">
            Nenhum original ainda
          </p>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink/65">
            Crie o primeiro texto para abrir o editor com a estrutura já pronta.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 pb-28 sm:grid-cols-2">
          {documents.map((doc) => (
            <li key={doc.id}>
              <OriginalCard
                document={doc}
                deleting={pendingId === doc.id}
                disabled={pendingId !== null}
                onDelete={handleDelete}
              />
            </li>
          ))}
        </ul>
      )}
    </SectionFrame>
      </div>
    </div>
      <OriginaisMobile
        user={user}
        preferences={preferences}
        documents={documents}
        dailyWords={dailyWords}
        isCreating={isCreating}
        isImporting={isImporting}
        pendingId={pendingId}
        onOpenPicker={handleOpenPicker}
        onDelete={handleDelete}
      />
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
          onSelect={(templateId, mode, layout) => {
            void handleCreateFromTemplate(templateId, mode, layout);
          }}
        />
      ) : null}
    </>
  );
}

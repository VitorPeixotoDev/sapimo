"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FileText, Loader2, Plus, Trash2 } from "lucide-react";
import { SectionFrame } from "@/components/dashboard/section-frame";
import {
  TemplatePickerDialog,
  type OriginalStartMode,
  type OriginalWriteLayout,
} from "@/components/dashboard/template-picker-dialog";
import { WritingHeatmap } from "@/components/dashboard/writing-heatmap";
import { clearLocalDocuments, listLocalDocuments } from "@/lib/db";
import type { DocumentListItem } from "@/lib/documents/types";
import { localDateKey, listDailyWords } from "@/lib/writing-activity";
import {
  createOwnedDocument,
  deleteOwnedDocument,
  importOwnedDocuments,
} from "@/src/actions/documents";
import { importOwnedDailyWords } from "@/src/actions/writing";

export function OriginaisPanel({
  documents,
  dailyWords,
}: {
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
    <div className="flex min-h-0 flex-1 flex-col">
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
    </SectionFrame>
      </div>
    </div>
  );
}

function OriginalCard({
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

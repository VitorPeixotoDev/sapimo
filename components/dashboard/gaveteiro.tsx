"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, FileText, Plus, StickyNote } from "lucide-react";
import { NoteCard } from "@/components/dashboard/note-card";
import { OriginalCard } from "@/components/dashboard/original-card";
import { DRAWER_ICONS } from "@/components/documents/drawer-icons";
import {
  DOCUMENT_STATUS_OPTIONS,
  type DocumentStatus,
} from "@/lib/documents/status";
import type { DocumentListItem } from "@/lib/documents/types";
import { NEW_NOTE_HREF, NOTES_DRAWER_ID, type NoteListItem } from "@/lib/notes/types";
import { cn } from "@/lib/utils";
import { updateDocumentStatus } from "@/src/actions/documents";

type DrawerId = DocumentStatus | typeof NOTES_DRAWER_ID;

const DRAWERS: readonly { id: DrawerId; label: string }[] = [
  ...DOCUMENT_STATUS_OPTIONS,
  { id: NOTES_DRAWER_ID, label: "Anotações" },
];

const EMPTY_DRAWER: Record<DocumentStatus, string> = {
  mesa_de_trabalho: "Nenhum texto na mesa.",
  oficina: "Nenhum texto em revisão.",
  gaveta_funda: "Nenhuma ideia na gaveta funda.",
  arquivo_vivo: "Nenhum texto concluído neste arquivo.",
};

export function Gaveteiro({
  documents,
  notes,
  pendingId,
  initialDrawer,
  onDelete,
  onDeleteNote,
  betaPick = false,
  betaCommentCounts = {},
  onBetaPick,
}: {
  documents: DocumentListItem[];
  notes: NoteListItem[];
  pendingId: string | null;
  initialDrawer?: typeof NOTES_DRAWER_ID;
  onDelete: (doc: DocumentListItem) => Promise<void>;
  onDeleteNote: (note: NoteListItem) => Promise<void>;
  betaPick?: boolean;
  betaCommentCounts?: Record<string, number>;
  onBetaPick?: (doc: DocumentListItem) => void;
}) {
  const router = useRouter();
  const baseId = useId();
  const [items, setItems] = useState(documents);
  const [noteItems, setNoteItems] = useState(notes);
  const [openDrawer, setOpenDrawer] = useState<DrawerId | null>(
    initialDrawer ?? "mesa_de_trabalho",
  );
  const [movingId, setMovingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(documents);
  }, [documents]);

  useEffect(() => {
    setNoteItems(notes);
  }, [notes]);

  async function handleMove(doc: DocumentListItem, status: DocumentStatus) {
    if (status === doc.status || movingId) return;
    const previous = items;
    setMovingId(doc.id);
    setItems((current) =>
      current.map((item) => (item.id === doc.id ? { ...item, status } : item)),
    );
    try {
      const { ok } = await updateDocumentStatus(doc.id, status);
      if (!ok) {
        setItems(previous);
        return;
      }
      router.refresh();
    } catch {
      setItems(previous);
    } finally {
      setMovingId(null);
    }
  }

  return (
    <section aria-label="Gaveteiro">
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        Gaveteiro
      </p>
      <ul className="mt-3 flex flex-col gap-3">
        {DRAWERS.map((drawer) => {
          const open = openDrawer === drawer.id;
          const isNotes = drawer.id === NOTES_DRAWER_ID;
          const docs = isNotes
            ? []
            : items.filter((item) => item.status === drawer.id);
          const count = isNotes ? noteItems.length : docs.length;
          const Icon = drawerIcon(drawer.id);
          const panelId = `${baseId}-${drawer.id}`;

          return (
            <li
              key={drawer.id}
              className={cn(
                "rounded-3xl border border-white/50 bg-white/50 shadow-sm shadow-black/5 backdrop-blur-md",
                open && "bg-white/70",
              )}
            >
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenDrawer(open ? null : drawer.id)}
                className="flex w-full items-center gap-3 px-4 py-4 text-left"
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/60 bg-white/70 text-ink/70">
                  <Icon className="size-4" strokeWidth={1.5} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {drawer.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink/50">
                    {countLabel(drawer.id, count)}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-ink/45 transition",
                    open && "rotate-180",
                  )}
                  strokeWidth={1.6}
                />
              </button>
              {open ? (
                <div id={panelId} className="px-3 pb-3">
                  {drawer.id === NOTES_DRAWER_ID ? (
                    <NotesDrawer
                      notes={noteItems}
                      pendingId={pendingId}
                      onDelete={onDeleteNote}
                    />
                  ) : docs.length === 0 ? (
                    <EmptyDrawer
                      status={drawer.id}
                      libraryEmpty={items.length === 0}
                    />
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {docs.map((doc) => (
                        <li key={doc.id}>
                          <OriginalCard
                            document={doc}
                            deleting={pendingId === doc.id}
                            moving={movingId === doc.id}
                            disabled={pendingId !== null || movingId !== null}
                            betaPick={betaPick}
                            betaCommentCount={betaCommentCounts[doc.id] ?? 0}
                            onDelete={onDelete}
                            onMove={betaPick ? undefined : handleMove}
                            onBetaPick={onBetaPick}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function EmptyDrawer({
  status,
  libraryEmpty,
}: {
  status: DocumentStatus;
  libraryEmpty: boolean;
}) {
  if (status === "mesa_de_trabalho" && libraryEmpty) {
    return (
      <div className="mb-2 flex flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/40 px-6 py-14 text-center">
        <FileText className="size-8 text-ink/35" strokeWidth={1.4} />
        <p className="mt-4 text-base font-medium text-ink">Nenhum original ainda</p>
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink/65">
          Crie o primeiro texto para abrir o editor com a estrutura já pronta.
          Ele entra na Mesa de Trabalho.
        </p>
      </div>
    );
  }

  return (
    <p className="rounded-2xl px-3 py-6 text-center text-sm text-ink/55">
      {EMPTY_DRAWER[status]}
    </p>
  );
}

function NotesDrawer({
  notes,
  pendingId,
  onDelete,
}: {
  notes: NoteListItem[];
  pendingId: string | null;
  onDelete: (note: NoteListItem) => Promise<void>;
}) {
  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Link
          href={NEW_NOTE_HREF}
          className="inline-flex h-10 items-center gap-2 rounded-2xl bg-ink px-4 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
        >
          <Plus className="size-4" strokeWidth={1.6} />
          Criar nota
        </Link>
      </div>
      {notes.length === 0 ? (
        <p className="rounded-2xl px-3 py-6 text-center text-sm text-ink/55">
          Nenhuma anotação ainda. O atalho do ícone também abre este editor.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {notes.map((note) => (
            <li key={note.id}>
              <NoteCard
                note={note}
                deleting={pendingId === note.id}
                disabled={pendingId !== null}
                onDelete={onDelete}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function drawerIcon(id: DrawerId) {
  if (id === NOTES_DRAWER_ID) return StickyNote;
  return DRAWER_ICONS[id];
}

function countLabel(id: DrawerId, count: number) {
  if (id === NOTES_DRAWER_ID) {
    return count === 1 ? "1 anotação" : `${count} anotações`;
  }
  return count === 1 ? "1 texto" : `${count} textos`;
}

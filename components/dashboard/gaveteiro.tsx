"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, FileText } from "lucide-react";
import { OriginalCard } from "@/components/dashboard/original-card";
import { DRAWER_ICONS } from "@/components/documents/drawer-icons";
import {
  DOCUMENT_STATUS_OPTIONS,
  type DocumentStatus,
} from "@/lib/documents/status";
import type { DocumentListItem } from "@/lib/documents/types";
import { cn } from "@/lib/utils";
import { updateDocumentStatus } from "@/src/actions/documents";

const EMPTY_DRAWER: Record<DocumentStatus, string> = {
  mesa_de_trabalho: "Nenhum texto na mesa.",
  oficina: "Nenhum texto em revisão.",
  gaveta_funda: "Nenhuma ideia na gaveta funda.",
  arquivo_vivo: "Nenhum texto concluído neste arquivo.",
};

export function Gaveteiro({
  documents,
  pendingId,
  onDelete,
}: {
  documents: DocumentListItem[];
  pendingId: string | null;
  onDelete: (doc: DocumentListItem) => Promise<void>;
}) {
  const router = useRouter();
  const baseId = useId();
  const [items, setItems] = useState(documents);
  const [openDrawer, setOpenDrawer] = useState<DocumentStatus | null>(
    "mesa_de_trabalho",
  );
  const [movingId, setMovingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(documents);
  }, [documents]);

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
        {DOCUMENT_STATUS_OPTIONS.map((drawer) => {
          const open = openDrawer === drawer.id;
          const docs = items.filter((item) => item.status === drawer.id);
          const Icon = DRAWER_ICONS[drawer.id];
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
                    {docs.length === 1 ? "1 texto" : `${docs.length} textos`}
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
                  {docs.length === 0 ? (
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
                            onDelete={onDelete}
                            onMove={handleMove}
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

"use client";

import { useMemo, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  downloadPublisherWord,
  mountPrintFrame,
  printPublisherHtml,
  publisherBlocks,
  publisherFileStem,
  publisherPrintHtml,
  publisherWordDocument,
  type PublisherChapterSource,
} from "@/lib/editor/publisher-export";
import type { PageSetup } from "@/lib/editor/page-setup";
import {
  recalledChapterContent,
  rememberChapterContent,
} from "@/lib/documents/chapter-cache";
import { readLocalDraft } from "@/lib/documents/draft-storage";
import { findDocumentNode, type ManuscriptNode } from "@/lib/manuscript";
import { cn } from "@/lib/utils";
import { getChapterContent } from "@/src/actions/documents";

type ExportIntent = "save" | "print";
type ExportFormat = "pdf" | "doc";
type ExportScope = "all" | "current" | "pick";

type PublisherExportBarProps = {
  title: string;
  nodes: ManuscriptNode[];
  activeNodeId: string;
  pageSetup: PageSetup;
  getActiveContent: () => JSONContent | null;
};

export function PublisherExportBar({
  title,
  nodes,
  activeNodeId,
  pageSetup,
  getActiveContent,
}: PublisherExportBarProps) {
  const chapters = useMemo(() => listChapters(nodes), [nodes]);
  const [intent, setIntent] = useState<ExportIntent | null>(null);
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const [scope, setScope] = useState<ExportScope>("all");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeTitle =
    chapters.find((chapter) => chapter.id === activeNodeId)?.title.trim() ||
    "Capítulo sem nome";
  const pickedIds =
    scope === "all"
      ? chapters.map((chapter) => chapter.id)
      : scope === "current"
        ? chapters.some((chapter) => chapter.id === activeNodeId)
          ? [activeNodeId]
          : []
        : chapters.filter((chapter) => selected.has(chapter.id)).map((chapter) => chapter.id);

  function open(next: ExportIntent) {
    setIntent(next);
    setFormat("pdf");
    setScope("all");
    setSelected(new Set(activeNodeId ? [activeNodeId] : []));
    setError(null);
    setPending(false);
  }

  function toggleChapter(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function confirm() {
    if (!intent || pickedIds.length === 0 || pending) return;
    setPending(true);
    setError(null);
    const frame = intent === "print" ? mountPrintFrame() : null;
    try {
      const sources = await loadSources(
        nodes,
        pickedIds,
        activeNodeId,
        getActiveContent(),
      );
      const stem = publisherFileStem(title);
      if (intent === "print") {
        if (!frame) throw new Error("Não foi possível abrir a impressão.");
        printPublisherHtml(frame, publisherPrintHtml(sources, pageSetup, title));
      } else if (format === "doc") {
        downloadPublisherWord(
          publisherWordDocument(sources, pageSetup, title),
          `${stem}.doc`,
        );
      } else {
        const { downloadPublisherPdf } = await import("@/lib/editor/publisher-pdf");
        downloadPublisherPdf(publisherBlocks(sources), pageSetup, title, `${stem}.pdf`);
      }
      setIntent(null);
    } catch (caught) {
      frame?.remove();
      setError(caught instanceof Error ? caught.message : "Não foi possível gerar o arquivo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-1.5 rounded-2xl border border-ink/20 bg-white p-1 shadow-lg shadow-black/10 ring-1 ring-ink/10">
        <button
          type="button"
          onClick={() => open("save")}
          className="inline-flex items-center gap-2 rounded-xl bg-ink px-3.5 py-2 text-sm font-medium text-paper shadow-sm transition hover:bg-ink/90"
        >
          <Download className="size-4" strokeWidth={1.75} />
          Baixar
        </button>
        <button
          type="button"
          onClick={() => open("print")}
          className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-paper"
        >
          <Printer className="size-4" strokeWidth={1.75} />
          Imprimir
        </button>
      </div>

      <Dialog
        open={intent !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setIntent(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{intent === "print" ? "Imprimir" : "Salvar arquivo"}</DialogTitle>
            <DialogDescription>
              {intent === "print"
                ? "Escolha quais capítulos entram na impressão."
                : "Escolha o formato e quais capítulos entram no arquivo."}
            </DialogDescription>
          </DialogHeader>

          {intent === "save" ? (
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium tracking-wide text-ink/60 uppercase">
                Formato
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["pdf", "PDF"],
                    ["doc", "DOC"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={format === id}
                    onClick={() => setFormat(id)}
                    className={cn(
                      "rounded-xl px-3 py-2 text-sm font-medium ring-1 transition",
                      format === id
                        ? "bg-ink text-paper ring-ink"
                        : "bg-white text-ink ring-ink/15 hover:bg-paper",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium tracking-wide text-ink/60 uppercase">
              Conteúdo
            </legend>
            <div className="space-y-1.5">
              <ScopeOption
                name="publisher-export-scope"
                checked={scope === "all"}
                onSelect={() => setScope("all")}
                label="Arquivo todo"
                hint="Todos os capítulos"
              />
              <ScopeOption
                name="publisher-export-scope"
                checked={scope === "current"}
                onSelect={() => setScope("current")}
                label="Capítulo atual"
                hint={activeTitle}
              />
              <ScopeOption
                name="publisher-export-scope"
                checked={scope === "pick"}
                onSelect={() => setScope("pick")}
                label="Selecionar capítulos"
                hint="Marque os capítulos na lista"
              />
            </div>
          </fieldset>

          {scope === "pick" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 text-xs text-ink/60">
                <span>
                  {selected.size} de {chapters.length}
                </span>
                <span className="flex gap-2">
                  <button
                    type="button"
                    className="underline-offset-2 hover:underline"
                    onClick={() => setSelected(new Set(chapters.map((chapter) => chapter.id)))}
                  >
                    Marcar todos
                  </button>
                  <button
                    type="button"
                    className="underline-offset-2 hover:underline"
                    onClick={() => setSelected(new Set())}
                  >
                    Limpar
                  </button>
                </span>
              </div>
              <ul className="max-h-52 space-y-1 overflow-y-auto rounded-xl bg-paper/70 p-1.5 ring-1 ring-ink/10">
                {chapters.map((chapter, index) => {
                  const checked = selected.has(chapter.id);
                  const label = chapter.title.trim() || "Capítulo sem nome";
                  return (
                    <li key={chapter.id}>
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-white">
                        <input
                          type="checkbox"
                          className="mt-0.5 size-4 accent-ink"
                          checked={checked}
                          onChange={() => toggleChapter(chapter.id)}
                        />
                        <span>
                          <span className="text-ink/45">{index + 1}. </span>
                          {label}
                          {chapter.id === activeNodeId ? (
                            <span className="text-ink/45"> · aberto</span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {error ? <p className="text-sm text-red-700">{error}</p> : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setIntent(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={pending || pickedIds.length === 0}
              onClick={() => void confirm()}
            >
              {pending
                ? "Preparando…"
                : intent === "print"
                  ? "Imprimir"
                  : format === "doc"
                    ? "Salvar DOC"
                    : "Salvar PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ScopeOption({
  name,
  checked,
  onSelect,
  label,
  hint,
}: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  label: string;
  hint: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2 ring-1 transition",
        checked ? "bg-white ring-2 ring-ink" : "bg-white/70 ring-ink/10 hover:bg-white",
      )}
    >
      <input
        type="radio"
        name={name}
        className="mt-1 accent-ink"
        checked={checked}
        onChange={onSelect}
      />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="block text-xs text-ink/55">{hint}</span>
      </span>
    </label>
  );
}

function listChapters(nodes: ManuscriptNode[]) {
  const chapters: { id: string; title: string }[] = [];
  function walk(items: ManuscriptNode[]) {
    for (const node of items) {
      if (node.type === "document") {
        chapters.push({ id: node.id, title: node.title });
        continue;
      }
      walk(node.children);
    }
  }
  walk(nodes);
  return chapters;
}

async function loadSources(
  nodes: ManuscriptNode[],
  ids: string[],
  activeNodeId: string,
  activeContent: JSONContent | null,
): Promise<PublisherChapterSource[]> {
  const sources = await Promise.all(
    ids.map(async (id) => {
      const node = findDocumentNode(nodes, id);
      if (!node) return null;
      return {
        title: node.title,
        content: await resolveContent(node.id, node.content, id === activeNodeId, activeContent),
      };
    }),
  );
  return sources.filter((source): source is PublisherChapterSource => source !== null);
}

async function resolveContent(
  chapterId: string,
  stored: JSONContent,
  isActive: boolean,
  activeContent: JSONContent | null,
) {
  if (isActive && activeContent) return activeContent;
  const draft = readLocalDraft(chapterId);
  if (draft?.content) return draft.content;
  const cached = recalledChapterContent(chapterId);
  if (cached) return cached;
  const remote = await getChapterContent(chapterId);
  if (remote.content) {
    rememberChapterContent(chapterId, remote.content);
    return remote.content;
  }
  return stored;
}

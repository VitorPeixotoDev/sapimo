"use client";

import { useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { X } from "lucide-react";
import { SapoMark } from "@/components/editor/sapo-mark";
import { textFromSapienteNode } from "@/lib/sapiente/content";
import { cn } from "@/lib/utils";

type SapientePanelProps = {
  content: JSONContent | null;
  offsetRight?: number;
  onClose: () => void;
  onChoosePath: (
    path: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
};

export function SapientePanel({
  content,
  offsetRight = 0,
  onClose,
  onChoosePath,
}: SapientePanelProps) {
  const blocks = Array.isArray(content?.content) ? content.content : [];
  const [copied, setCopied] = useState(false);
  const [chosenPath, setChosenPath] = useState<string | null>(null);
  const [pathBusy, setPathBusy] = useState(false);
  const [pathError, setPathError] = useState<string | null>(null);
  let inContinuations = false;
  let continuationNoteShown = false;
  const copyText = blocks
    .map((node) => {
      const text = textFromSapienteNode(node).trim();
      if (!text) return "";
      return node.type === "heading" ? text.toUpperCase() : text;
    })
    .filter(Boolean)
    .join("\n\n");

  async function copyBriefing() {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <aside
      data-preserve-editor-focus
      aria-label="Sapo, auxiliar de escrita"
      className="fixed top-16 z-40 flex max-h-[min(78vh,40rem)] w-[min(calc(100vw-5.5rem),24rem)] flex-col overflow-hidden rounded-3xl border border-ink/15 bg-white text-ink shadow-xl shadow-black/15"
      style={{ right: 68 + offsetRight }}
    >
      <div className="flex items-center gap-2 border-b border-gray-200/70 px-4 py-3">
        <SapoMark className="size-6" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium tracking-tight">Sapo</h2>
          <p className="text-[11px] text-gray-500">auxiliar de escrita</p>
        </div>
        <button
          type="button"
          aria-label="Fechar briefing"
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClose}
          className="inline-flex size-8 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="sapiente-panel-body min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {blocks.length === 0 ? (
          <p className="text-sm leading-relaxed text-gray-500">
            Peça um briefing na Trama para o Sapiente preencher notas deste
            capítulo.
          </p>
        ) : (
          blocks.map((node, index) => {
            const text = textFromSapienteNode(node).trim();
            if (!text) return null;
            if (node.type === "heading") {
              inContinuations = text === "Possibilidades de continuidade";
              return (
                <h3 key={`${node.type}-${index}`} className="sapiente-panel-heading">
                  {text}
                </h3>
              );
            }
            if (inContinuations && node.type === "paragraph") {
              const path = text.replace(/^\d+\.\s*/, "").trim();
              const showNote = !continuationNoteShown;
              continuationNoteShown = true;
              const selected = chosenPath === path;
              return (
                <div key={`${node.type}-${index}`} className="mb-2">
                  {showNote ? (
                    <p className="mb-2 text-[11px] leading-relaxed text-ink/45">
                      Escolha um caminho. O Sapo preenche o início de cada
                      etapa da estrutura com uma sugestão.
                    </p>
                  ) : null}
                  <button
                    type="button"
                    disabled={pathBusy || !path}
                    aria-pressed={selected}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (!path || pathBusy) return;
                      setPathBusy(true);
                      setPathError(null);
                      void onChoosePath(path).then((result) => {
                        setPathBusy(false);
                        if (result.ok) {
                          setChosenPath(path);
                          return;
                        }
                        setPathError(result.error);
                      });
                    }}
                    className={cn(
                      "w-full rounded-2xl border px-3 py-2 text-left text-sm leading-relaxed transition disabled:opacity-60",
                      selected
                        ? "border-ink bg-ink text-paper"
                        : "border-ink/10 bg-ink/5 text-ink hover:bg-ink/10",
                    )}
                  >
                    {path}
                  </button>
                </div>
              );
            }
            return (
              <p key={`${node.type}-${index}`} className="sapiente-panel-copy">
                {text}
              </p>
            );
          })
        )}
        {pathBusy ? (
          <p className="mt-2 text-[11px] text-ink/45">Preenchendo as etapas…</p>
        ) : null}
        {pathError ? (
          <p className="mt-2 text-[11px] leading-relaxed text-ink/70">{pathError}</p>
        ) : null}
        {chosenPath && !pathBusy ? (
          <p className="mt-2 text-[11px] text-ink/45">
            Sugestão aplicada no início de cada etapa.
          </p>
        ) : null}
        {copyText ? (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void copyBriefing()}
              className="text-[11px] text-ink/40 transition hover:text-ink/70"
            >
              {copied ? "Copiado" : "Copiar briefing"}
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

"use client";

import type { JSONContent } from "@tiptap/react";
import { Sparkles, X } from "lucide-react";
import { textFromSapienteNode } from "@/lib/sapiente/content";
import { SAPIENTE_LABEL } from "@/lib/sapiente/constants";

type SapientePanelProps = {
  content: JSONContent | null;
  offsetRight?: number;
  onClose: () => void;
};

export function SapientePanel({
  content,
  offsetRight = 0,
  onClose,
}: SapientePanelProps) {
  const blocks = Array.isArray(content?.content) ? content.content : [];

  return (
    <aside
      data-preserve-editor-focus
      aria-label={SAPIENTE_LABEL}
      className="fixed top-16 z-40 flex max-h-[min(72vh,36rem)] w-[min(calc(100vw-5.5rem),20rem)] flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white/90 text-ink shadow-lg shadow-black/10 backdrop-blur-md"
      style={{ right: 56 + offsetRight }}
    >
      <div className="flex items-center gap-2 border-b border-gray-200/70 px-4 py-3">
        <Sparkles className="size-4 text-gray-500" strokeWidth={1.6} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium tracking-tight">Sapiente</h2>
          <p className="text-[11px] text-gray-500">auxiliar de escrita</p>
        </div>
        <button
          type="button"
          aria-label="Fechar Sapiente"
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
              return (
                <h3 key={`${node.type}-${index}`} className="sapiente-panel-heading">
                  {text}
                </h3>
              );
            }
            return (
              <p key={`${node.type}-${index}`} className="sapiente-panel-copy">
                {text}
              </p>
            );
          })
        )}
      </div>
    </aside>
  );
}

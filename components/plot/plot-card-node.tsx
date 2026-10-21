"use client";

import { createContext, useContext, useEffect } from "react";
import {
  Handle,
  Position,
  useUpdateNodeInternals,
  type NodeProps,
} from "@xyflow/react";
import { Trash2 } from "lucide-react";
import {
  PLOT_CARD_LABELS,
  type PlotCardData,
  type PlotCardNode,
} from "@/lib/plot/types";
import { PlotTextArea, PlotTextInput } from "@/components/plot/plot-editable-title";
import { cn } from "@/lib/utils";

const HEADER_COLORS: Record<PlotCardNode["data"]["type"], string> = {
  Personagem: "bg-[#4a6fa5]",
  Cena: "bg-[#c4843c]",
  Cenario: "bg-[#3f7a63]",
};

const TITLE_PLACEHOLDERS: Record<PlotCardNode["data"]["type"], string> = {
  Personagem: "Nome...",
  Cena: "Título...",
  Cenario: "Local...",
};

export const PlotCardActionsContext = createContext<{
  requestDelete: (id: string, label: string) => void;
  chapterTitles: Record<string, string>;
  updateCardData: (id: string, patch: Partial<PlotCardData>) => void;
} | null>(null);

function usePlotCardActions() {
  const actions = useContext(PlotCardActionsContext);
  if (!actions) {
    throw new Error("PlotCardNode precisa do PlotCardActionsContext.");
  }
  return actions;
}

function Connector({
  id,
  type,
  position,
  label,
}: {
  id: string;
  type: "source" | "target";
  position: Position;
  label: string;
}) {
  return (
    <Handle
      id={id}
      type={type}
      position={position}
      isConnectable
      isConnectableStart
      isConnectableEnd
      aria-label={label}
      className="plot-card-handle"
    />
  );
}

export function PlotCardNode({ id, data, selected }: NodeProps<PlotCardNode>) {
  const updateNodeInternals = useUpdateNodeInternals();
  const { requestDelete, chapterTitles, updateCardData } = usePlotCardActions();
  const label = data.title.trim() || PLOT_CARD_LABELS[data.type];
  const chapterTitle =
    (data.chapterId && chapterTitles[data.chapterId]) || null;

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, updateNodeInternals]);

  return (
    <div className="relative w-64">
      <div
        className={cn(
          "flex flex-col overflow-hidden rounded-3xl border bg-white/85 shadow-sm shadow-black/5 backdrop-blur-md transition",
          selected
            ? "border-ink/25 ring-1 ring-ink/15"
            : "border-white/60 hover:bg-white",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2 px-3 py-1.5",
            HEADER_COLORS[data.type],
          )}
        >
          <span className="min-w-0 flex-1 truncate text-[11px] font-medium tracking-[0.18em] text-white uppercase">
            {PLOT_CARD_LABELS[data.type]}
          </span>
          <button
            type="button"
            aria-label={`Descartar ${label}`}
            onClick={(event) => {
              event.stopPropagation();
              requestDelete(id, label);
            }}
            className="nodrag nopan inline-flex size-7 shrink-0 items-center justify-center rounded-xl text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <Trash2 className="size-3.5" strokeWidth={1.8} />
          </button>
        </div>

        <div className="flex flex-col gap-2 p-4">
          {chapterTitle ? (
            <p className="text-[11px] font-medium tracking-[0.16em] text-ink/40 uppercase">
              {chapterTitle}
            </p>
          ) : null}
          <PlotTextInput
            className="bg-transparent text-lg font-medium tracking-tight text-ink outline-none placeholder:text-ink/35"
            value={data.title}
            onValueChange={(title) => updateCardData(id, { title })}
            placeholder={TITLE_PLACEHOLDERS[data.type]}
          />
          <PlotTextArea
            className="h-20 resize-none bg-transparent text-sm leading-relaxed text-ink/70 outline-none placeholder:text-ink/35"
            value={data.description}
            onValueChange={(description) => updateCardData(id, { description })}
            placeholder="Descreva os detalhes aqui..."
          />
        </div>
      </div>

      <Connector
        id="top"
        type="target"
        position={Position.Top}
        label="Ligar a este cartão"
      />
      <Connector
        id="right"
        type="source"
        position={Position.Right}
        label="Ligar este cartão pela direita"
      />
      <Connector
        id="bottom"
        type="source"
        position={Position.Bottom}
        label="Ligar este cartão a outro"
      />
      <Connector
        id="left"
        type="target"
        position={Position.Left}
        label="Ligar a este cartão pela esquerda"
      />
    </div>
  );
}

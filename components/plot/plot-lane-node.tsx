"use client";

import type { NodeProps } from "@xyflow/react";
import type { PlotLaneNode } from "@/lib/plot/types";
import { cn } from "@/lib/utils";

export function PlotLaneNodeView({ data }: NodeProps<PlotLaneNode>) {
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col rounded-3xl border border-dashed bg-gray-50/50 shadow-sm shadow-black/5",
        data.active
          ? "border-ink/40 bg-white/70"
          : "border-ink/20",
      )}
    >
      <div className="px-5 py-4">
        <p className="text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
          {data.kicker}
        </p>
        <h2 className="mt-1 text-lg font-medium tracking-tight text-ink">
          {data.title}
        </h2>
      </div>
      {data.empty ? (
        <p className="mt-auto px-5 pb-5 text-sm leading-relaxed text-ink/35">
          Solte cartões neste ato.
        </p>
      ) : null}
    </div>
  );
}

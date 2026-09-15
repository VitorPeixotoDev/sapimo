"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react";
import { Unlink } from "lucide-react";
import type { PlotEdge } from "@/lib/plot/types";

export function PlotLinkEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  selected,
}: EdgeProps<PlotEdge>) {
  const { deleteElements } = useReactFlow();
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={style}
      />
      <EdgeLabelRenderer>
        <button
          type="button"
          aria-label="Encerrar ligação"
          title="Encerrar ligação"
          onClick={(event) => {
            event.stopPropagation();
            void deleteElements({ edges: [{ id }] });
          }}
          className="nodrag nopan absolute inline-flex size-7 items-center justify-center rounded-full border border-white/60 bg-white/90 text-ink/70 shadow-sm shadow-black/10 backdrop-blur-md transition hover:bg-white hover:text-ink"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
            opacity: selected ? 1 : undefined,
          }}
        >
          <Unlink className="size-3.5" strokeWidth={1.8} />
        </button>
      </EdgeLabelRenderer>
    </>
  );
}

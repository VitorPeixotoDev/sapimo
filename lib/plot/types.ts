import type { Edge, Node } from "@xyflow/react";

export const PLOT_CARD_KINDS = ["Personagem", "Cena", "Cenario"] as const;

export type PlotCardKind = (typeof PLOT_CARD_KINDS)[number];

export type PlotCardData = {
  type: PlotCardKind;
  title: string;
  description: string;
  chapterId?: string;
};

export type PlotLaneData = {
  kicker: string;
  title: string;
  empty?: boolean;
  active?: boolean;
};

export type PlotCardNode = Node<PlotCardData, "plotCard">;
export type PlotLaneNode = Node<PlotLaneData, "plotLane">;
export type PlotFlowNode = PlotLaneNode | PlotCardNode;

export type PlotEdge = Edge;

export type PlotFreeStory = {
  id: string;
  context: string;
};

export type PlotSnapshot = {
  nodes: PlotFlowNode[];
  edges: PlotEdge[];
  freeStories?: PlotFreeStory[];
  chapterContexts?: PlotFreeStory[];
};

export const MAX_FREE_STORY_CONTEXT = 2000;

export const PLOT_CARD_LABELS: Record<PlotCardKind, string> = {
  Personagem: "Personagem",
  Cena: "Cena",
  Cenario: "Cenário",
};

export function isPlotCardKind(value: unknown): value is PlotCardKind {
  return (
    typeof value === "string" &&
    (PLOT_CARD_KINDS as readonly string[]).includes(value)
  );
}

export function isPlotLaneNode(
  node: PlotFlowNode | undefined,
): node is PlotLaneNode {
  return node?.type === "plotLane";
}

export function isPlotCardNode(
  node: PlotFlowNode | undefined,
): node is PlotCardNode {
  return node?.type === "plotCard";
}

import { ensureLanes } from "@/lib/plot/lanes";
import type { ManuscriptStructure } from "@/lib/manuscript/types";
import {
  isPlotCardKind,
  MAX_FREE_STORY_CONTEXT,
  type PlotCardNode,
  type PlotEdge,
  type PlotFlowNode,
  type PlotFreeStory,
  type PlotLaneNode,
  type PlotSnapshot,
} from "@/lib/plot/types";

const MAX_PLOT_NODES = 500;
const MAX_PLOT_EDGES = 1000;
const MAX_PLOT_TITLE = 180;
const MAX_PLOT_DESCRIPTION = 4000;
const MAX_PLOT_KICKER = 80;
const MAX_COORD = 100_000;
const MAX_FREE_STORIES = 40;

const defaultSnapshots = new Map<string, PlotSnapshot>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function clip(value: string, max: number) {
  return value.slice(0, max);
}

function asFiniteNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asPosition(value: unknown) {
  if (!isRecord(value)) return null;
  const x = asFiniteNumber(value.x);
  const y = asFiniteNumber(value.y);
  if (x === null || y === null) return null;
  return {
    x: Math.min(Math.max(x, -MAX_COORD), MAX_COORD),
    y: Math.min(Math.max(y, -MAX_COORD), MAX_COORD),
  };
}

function asLaneNode(value: Record<string, unknown>): PlotLaneNode | null {
  if (value.type !== "plotLane" && value.type !== "group") return null;
  if (typeof value.id !== "string" || !value.id) return null;
  const position = asPosition(value.position);
  if (!position) return null;
  const data = isRecord(value.data) ? value.data : {};
  const width = asFiniteNumber(value.width) ?? undefined;
  const height = asFiniteNumber(value.height) ?? undefined;

  return {
    id: value.id,
    type: "plotLane",
    position,
    data: {
      kicker:
        typeof data.kicker === "string"
          ? clip(data.kicker, MAX_PLOT_KICKER)
          : "Ato",
      title:
        typeof data.title === "string"
          ? clip(data.title, MAX_PLOT_TITLE)
          : "Trama",
    },
    width,
    height,
  };
}

function asCardNode(value: Record<string, unknown>): PlotCardNode | null {
  if (value.type !== "plotCard") return null;
  if (typeof value.id !== "string" || !value.id) return null;
  const position = asPosition(value.position);
  if (!position) return null;
  if (!isRecord(value.data) || !isPlotCardKind(value.data.type)) return null;

  const parentId =
    typeof value.parentId === "string" && value.parentId
      ? value.parentId
      : undefined;
  const measuredWidth = isRecord(value.measured)
    ? asFiniteNumber(value.measured.width)
    : null;
  const measuredHeight = isRecord(value.measured)
    ? asFiniteNumber(value.measured.height)
    : null;

  return {
    id: value.id,
    type: "plotCard",
    position,
    parentId,
    extent: undefined,
    expandParent: false,
    measured:
      measuredWidth !== null && measuredHeight !== null
        ? { width: measuredWidth, height: measuredHeight }
        : undefined,
    data: {
      type: value.data.type,
      title:
        typeof value.data.title === "string"
          ? clip(value.data.title, MAX_PLOT_TITLE)
          : "",
      description:
        typeof value.data.description === "string"
          ? clip(value.data.description, MAX_PLOT_DESCRIPTION)
          : "",
      chapterId:
        typeof value.data.chapterId === "string" && value.data.chapterId
          ? value.data.chapterId
          : undefined,
    },
  };
}

function asPlotNode(value: unknown): PlotFlowNode | null {
  if (!isRecord(value)) return null;
  return asLaneNode(value) ?? asCardNode(value);
}

function asContextList(value: unknown, max: number): PlotFreeStory[] {
  if (!Array.isArray(value)) return [];
  const stories: PlotFreeStory[] = [];
  const seen = new Set<string>();

  for (const item of value.slice(0, max)) {
    if (!isRecord(item)) continue;
    if (typeof item.id !== "string" || !item.id.trim() || seen.has(item.id)) {
      continue;
    }
    seen.add(item.id);
    stories.push({
      id: item.id.trim(),
      context:
        typeof item.context === "string"
          ? clip(item.context, MAX_FREE_STORY_CONTEXT)
          : "",
    });
  }

  return stories;
}

function asFreeStories(value: unknown) {
  return asContextList(value, MAX_FREE_STORIES);
}

function asPlotEdge(value: unknown): PlotEdge | null {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id) {
    return null;
  }
  if (typeof value.source !== "string" || typeof value.target !== "string") {
    return null;
  }
  if (!value.source || !value.target) return null;

  return {
    id: value.id,
    type: "plotLink",
    source: value.source,
    target: value.target,
    sourceHandle:
      typeof value.sourceHandle === "string" ? value.sourceHandle : undefined,
    targetHandle:
      typeof value.targetHandle === "string" ? value.targetHandle : undefined,
    animated: true,
    style: { stroke: "#232421", strokeWidth: 1.5 },
  };
}

export function sanitizePlotSnapshot(value: unknown): PlotSnapshot | null {
  if (!isRecord(value)) return null;

  const nodes = Array.isArray(value.nodes)
    ? value.nodes
        .slice(0, MAX_PLOT_NODES)
        .map(asPlotNode)
        .filter((node): node is PlotFlowNode => node !== null)
    : [];
  const edges = Array.isArray(value.edges)
    ? value.edges
        .slice(0, MAX_PLOT_EDGES)
        .map(asPlotEdge)
        .filter((edge): edge is PlotEdge => edge !== null)
    : [];

  return {
    nodes,
    edges,
    freeStories: asFreeStories(value.freeStories),
    chapterContexts: asContextList(value.chapterContexts, 80),
  };
}

export function serializePlotSnapshot(snapshot: PlotSnapshot): PlotSnapshot {
  return sanitizePlotSnapshot(snapshot) ?? { nodes: [], edges: [] };
}

export function plotHasUserData(snapshot: PlotSnapshot) {
  return (
    snapshot.edges.length > 0 ||
    snapshot.nodes.some((node) => node.type === "plotCard") ||
    (snapshot.freeStories?.length ?? 0) > 0 ||
    (snapshot.chapterContexts?.some((item) => item.context.trim()) ?? false)
  );
}

function templateKey(templateId?: string) {
  return templateId?.trim() || "romance_3_acts";
}

export function getDefaultPlotSnapshot(
  templateId?: string,
  structure?: ManuscriptStructure,
): PlotSnapshot {
  const key = structure
    ? `structure:${structure.templateId}:${structure.nodes.map((node) => node.id).join(",")}`
    : templateKey(templateId);
  const cached = defaultSnapshots.get(key);
  if (cached) return cached;
  const snapshot = ensureLanes({ nodes: [], edges: [] }, templateId, structure);
  defaultSnapshots.set(key, snapshot);
  return snapshot;
}

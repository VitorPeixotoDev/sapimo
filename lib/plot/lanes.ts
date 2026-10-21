import {
  getProjectTemplate,
  templateChapterHintsByAct,
  type TemplateChapterHint,
} from "@/lib/manuscript/templates";
import { isFreeLayout } from "@/lib/manuscript";
import type {
  ManuscriptStructure,
  ManuscriptStructureNode,
  TemplateNode,
} from "@/lib/manuscript/types";
import {
  isPlotCardNode,
  isPlotLaneNode,
  type PlotCardNode,
  type PlotFlowNode,
  type PlotFreeStory,
  type PlotLaneNode,
  type PlotSnapshot,
} from "@/lib/plot/types";

export const FREE_PLOT_LANE_ID = "lane:free";

export const LANE_WIDTH = 400;
export const LANE_HEIGHT = 800;
export const LANE_GAP = 40;
export const SNAP_GRID: [number, number] = [20, 20];
export const CARD_WIDTH = 256;
export const CARD_HEIGHT = 200;
export const CARD_INSET_X = 80;
export const CARD_INSET_Y = 80;
export const CARD_STACK_GAP = 220;
export const CARD_COLUMN_GAP = 40;

const FALLBACK_LANES = [
  { id: "lane:act_1", kicker: "Ato I", title: "Apresentação" },
  { id: "lane:act_2", kicker: "Ato II", title: "Confronto" },
  { id: "lane:act_3", kicker: "Ato III", title: "Resolução" },
] as const;

export type PlotChapterDefinition = {
  id: string;
  title: string;
  hint?: TemplateChapterHint;
};

export type PlotActDefinition = {
  id: string;
  kicker: string;
  title: string;
  chapters: PlotChapterDefinition[];
};

export type LaneDefinition = {
  id: string;
  kicker: string;
  title: string;
};

type OutlineNode = ManuscriptStructureNode | TemplateNode;

function snap(value: number) {
  const [grid] = SNAP_GRID;
  return Math.round(value / grid) * grid;
}

function parseActTitle(
  title: string,
  index: number,
  actLabel?: string,
): Pick<LaneDefinition, "kicker" | "title"> {
  const label = actLabel?.trim();
  if (label) {
    return { kicker: label, title };
  }
  const match = title.match(/^(Ato\s+[^:]+):\s*(.+)$/i);
  if (match) {
    return { kicker: match[1], title: match[2] };
  }
  return { kicker: `Parte ${index + 1}`, title };
}

function collectChapters(nodes: OutlineNode[]): PlotChapterDefinition[] {
  const chapters: PlotChapterDefinition[] = [];
  for (const node of nodes) {
    if (node.type === "document") {
      chapters.push({ id: node.id, title: node.title });
      continue;
    }
    chapters.push(...collectChapters(node.children));
  }
  return chapters;
}

function actsFromOutline(
  nodes: OutlineNode[],
  templateId?: string,
): PlotActDefinition[] {
  const folders = nodes.filter(
    (node): node is Extract<OutlineNode, { type: "folder" }> =>
      node.type === "folder",
  );

  if (folders.length > 0) {
    return folders.map((folder, index) => ({
      id: `lane:${folder.id}`,
      ...parseActTitle(
        folder.title,
        index,
        "actLabel" in folder ? folder.actLabel : undefined,
      ),
      chapters: collectChapters(folder.children),
    }));
  }

  const chapters = collectChapters(nodes);
  if (chapters.length === 0) return [];

  return [
    {
      id: "lane:root",
      kicker: "Estrutura",
      title: getProjectTemplate(templateId ?? "")?.name ?? "Original",
      chapters,
    },
  ];
}

function normalizeChapterTitle(title: string) {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^\d+[\).:\-\s]+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function resolveChapterHint(
  pool: TemplateChapterHint[],
  title: string,
  index: number,
  sameLength: boolean,
): TemplateChapterHint | undefined {
  const normalized = normalizeChapterTitle(title);
  const byTitle = pool.find(
    (hint) =>
      normalizeChapterTitle(hint.originalTitle) === normalized ||
      normalizeChapterTitle(hint.heading) === normalized,
  );
  if (byTitle) return byTitle;
  if (/novo capítulo/i.test(title)) return undefined;
  if (sameLength) return pool[index];
  return undefined;
}

function attachTemplateHints(
  acts: PlotActDefinition[],
  templateId?: string,
): PlotActDefinition[] {
  const pools = templateChapterHintsByAct(templateId ?? "");
  if (pools.length === 0) return acts;

  return acts.map((act, actIndex) => {
    const pool = pools[actIndex] ?? [];
    const sameLength = pool.length === act.chapters.length;

    return {
      ...act,
      chapters: act.chapters.map((chapter, chapterIndex) => ({
        ...chapter,
        hint: resolveChapterHint(pool, chapter.title, chapterIndex, sameLength),
      })),
    };
  });
}

export function getActDefinitions(
  structure?: ManuscriptStructure,
  templateId?: string,
  excludeChapterIds?: ReadonlySet<string>,
): PlotActDefinition[] {
  const resolvedTemplateId = structure?.templateId || templateId;
  let acts: PlotActDefinition[] = [];

  if (structure?.nodes.length) {
    const outlined = actsFromOutline(structure.nodes, resolvedTemplateId);
    if (outlined.length > 0) {
      acts = isFreeLayout(structure)
        ? outlined
        : attachTemplateHints(outlined, resolvedTemplateId);
    }
  }

  if (acts.length === 0 && !isFreeLayout(structure)) {
    const template = getProjectTemplate(templateId ?? "romance_3_acts");
    if (template) {
      const outlined = actsFromOutline(template.nodes, template.template_id);
      if (outlined.length > 0) {
        acts = attachTemplateHints(outlined, template.template_id);
      }
    }
    if (acts.length === 0) {
      acts = FALLBACK_LANES.map((lane) => ({ ...lane, chapters: [] }));
    }
  }

  return omitExcludedChapters(acts, excludeChapterIds);
}

function omitExcludedChapters(
  acts: PlotActDefinition[],
  excludeChapterIds?: ReadonlySet<string>,
) {
  if (!excludeChapterIds || excludeChapterIds.size === 0) return acts;

  return acts.flatMap((act) => {
    const chapters = act.chapters.filter(
      (chapter) => !excludeChapterIds.has(chapter.id),
    );
    if (act.id === "lane:root" && chapters.length === 0) return [];
    return [{ ...act, chapters }];
  });
}

export function getLaneDefinitions(
  templateId?: string,
  structure?: ManuscriptStructure,
): LaneDefinition[] {
  return getActDefinitions(structure, templateId).map(
    ({ id, kicker, title }) => ({ id, kicker, title }),
  );
}

export function findActForChapter(
  acts: PlotActDefinition[],
  chapterId: string,
): PlotActDefinition | undefined {
  return acts.find((act) =>
    act.chapters.some((chapter) => chapter.id === chapterId),
  );
}

export function chapterTitleMap(
  acts: PlotActDefinition[],
): Record<string, string> {
  return Object.fromEntries(
    acts.flatMap((act) =>
      act.chapters.map((chapter) => [chapter.id, chapter.title]),
    ),
  );
}

export function lockLane(node: PlotLaneNode, index: number): PlotLaneNode {
  return {
    ...node,
    type: "plotLane",
    position: { x: index * (LANE_WIDTH + LANE_GAP), y: 0 },
    style: { width: LANE_WIDTH, height: LANE_HEIGHT },
    width: LANE_WIDTH,
    height: LANE_HEIGHT,
    initialWidth: LANE_WIDTH,
    initialHeight: LANE_HEIGHT,
    draggable: false,
    selectable: false,
    deletable: false,
    connectable: false,
    dragging: false,
    selected: false,
    zIndex: 0,
  };
}

export function createFreePlotLane(index = 0): PlotLaneNode {
  return lockLane(
    {
      id: FREE_PLOT_LANE_ID,
      type: "plotLane",
      position: { x: 0, y: 0 },
      data: { kicker: "Fora dos atos", title: "Trama livre" },
    },
    index,
  );
}

export function createLaneNodes(
  templateId?: string,
  structure?: ManuscriptStructure,
  excludeChapterIds?: ReadonlySet<string>,
): PlotLaneNode[] {
  return getActDefinitions(structure, templateId, excludeChapterIds).map((definition, index) =>
    lockLane(
      {
        id: definition.id,
        type: "plotLane",
        position: { x: index * (LANE_WIDTH + LANE_GAP), y: 0 },
        data: { kicker: definition.kicker, title: definition.title },
      },
      index,
    ),
  );
}

export function nextCardPositionInLane(
  nodes: PlotFlowNode[],
  laneId: string,
): { x: number; y: number } {
  const children = nodes.filter(
    (node) => isPlotCardNode(node) && node.parentId === laneId,
  );
  if (children.length === 0) {
    return { x: CARD_INSET_X, y: CARD_INSET_Y };
  }

  const maxY = children.reduce(
    (highest, node) => Math.max(highest, node.position.y),
    CARD_INSET_Y,
  );
  return { x: CARD_INSET_X, y: snap(maxY + CARD_STACK_GAP) };
}

export function nextCardPositionInChapter(
  nodes: PlotFlowNode[],
  laneId: string,
  chapterId: string,
  chapterIndex: number,
): { x: number; y: number } {
  const columnX = CARD_INSET_X + chapterIndex * (CARD_WIDTH + CARD_COLUMN_GAP);
  const siblings = nodes.filter(
    (node) =>
      isPlotCardNode(node) &&
      node.parentId === laneId &&
      node.data.chapterId === chapterId,
  );
  if (siblings.length === 0) {
    return { x: columnX, y: CARD_INSET_Y };
  }

  const maxY = siblings.reduce(
    (highest, node) => Math.max(highest, node.position.y),
    CARD_INSET_Y,
  );
  return { x: columnX, y: snap(maxY + CARD_STACK_GAP) };
}

export function clampToLane(position: { x: number; y: number }) {
  const maxX = LANE_WIDTH - CARD_WIDTH - 20;
  const maxY = LANE_HEIGHT - CARD_HEIGHT - 20;
  return {
    x: Math.min(Math.max(20, snap(position.x)), Math.max(20, maxX)),
    y: Math.min(
      Math.max(CARD_INSET_Y, snap(position.y)),
      Math.max(CARD_INSET_Y, maxY),
    ),
  };
}

export function attachCardToLane(
  card: PlotCardNode,
  lane: PlotLaneNode,
  absolute: { x: number; y: number },
): PlotCardNode {
  return {
    ...card,
    parentId: lane.id,
    extent: "parent",
    expandParent: false,
    position: clampToLane({
      x: absolute.x - lane.position.x,
      y: absolute.y - lane.position.y,
    }),
  };
}

export function releaseCardFromParent(
  card: PlotCardNode,
  absolute: { x: number; y: number },
): PlotCardNode {
  return {
    ...card,
    parentId: undefined,
    extent: undefined,
    position: { x: snap(absolute.x), y: snap(absolute.y) },
  };
}

function laneKey(kicker: string, title: string) {
  return `${kicker}::${title}`.toLowerCase();
}

function remapParentId(
  parentId: string | undefined,
  existingLanes: PlotLaneNode[],
  mergedLanes: PlotLaneNode[],
) {
  if (!parentId) return undefined;
  if (mergedLanes.some((lane) => lane.id === parentId)) return parentId;

  const previous = existingLanes.find((lane) => lane.id === parentId);
  if (!previous) return parentId;

  const match = mergedLanes.find(
    (lane) =>
      laneKey(lane.data.kicker, lane.data.title) ===
      laneKey(previous.data.kicker, previous.data.title),
  );
  return match?.id ?? parentId;
}

export function ensureLanes(
  snapshot: PlotSnapshot,
  templateId?: string,
  structure?: ManuscriptStructure,
): PlotSnapshot {
  const rootDocumentIds = new Set(
    structure?.nodes
      .filter((node) => node.type === "document")
      .map((node) => node.id) ?? [],
  );
  const excludeFreeIds = new Set(
    (snapshot.freeStories ?? [])
      .map((story) => story.id)
      .filter((id) => !structure || rootDocumentIds.has(id)),
  );
  const acts = getActDefinitions(structure, templateId, excludeFreeIds);
  const lanes = createLaneNodes(templateId, structure, excludeFreeIds);
  const laneIds = new Set(lanes.map((lane) => lane.id));
  const existingLanes = snapshot.nodes.filter(isPlotLaneNode);
  const hadLanes = existingLanes.length > 0;
  const existingById = new Map(existingLanes.map((lane) => [lane.id, lane]));

  const mergedLanes = lanes.map((lane, index) => {
    const existing = existingById.get(lane.id);
    if (!existing) return lane;
    return lockLane(
      {
        ...existing,
        data: lane.data,
      },
      index,
    );
  });

  const chaptersByLane = new Map(
    acts.map((act) => [act.id, act.chapters.map((chapter) => chapter.id)]),
  );
  const actChapterIds = new Set(
    acts.flatMap((act) => act.chapters.map((chapter) => chapter.id)),
  );
  const freeStories = keptFreeStories(
    snapshot.freeStories,
    structure ? rootDocumentIds : null,
    actChapterIds,
  );
  const freeIds = new Set(freeStories.map((story) => story.id));
  const previousFreeIds = new Set(
    (snapshot.freeStories ?? []).map((story) => story.id),
  );

  if (freeStories.length > 0) {
    mergedLanes.push(createFreePlotLane(mergedLanes.length));
    laneIds.add(FREE_PLOT_LANE_ID);
    chaptersByLane.set(
      FREE_PLOT_LANE_ID,
      freeStories.map((story) => story.id),
    );
  }

  let orphanIndex = 0;
  const cards = snapshot.nodes.filter(isPlotCardNode).flatMap((card) => {
    const incomingChapterId = card.data.chapterId;
    if (incomingChapterId && freeIds.has(incomingChapterId)) {
      return [
        {
          ...card,
          parentId: FREE_PLOT_LANE_ID,
          extent: undefined,
          expandParent: false,
          data: { ...card.data, chapterId: incomingChapterId },
        },
      ];
    }

    if (
      incomingChapterId &&
      previousFreeIds.has(incomingChapterId) &&
      !actChapterIds.has(incomingChapterId)
    ) {
      return [];
    }

    if (
      incomingChapterId &&
      actChapterIds.has(incomingChapterId) &&
      card.parentId === FREE_PLOT_LANE_ID
    ) {
      const act = acts.find((item) =>
        item.chapters.some((chapter) => chapter.id === incomingChapterId),
      );
      if (act) {
        return [
          {
            ...card,
            parentId: act.id,
            extent: undefined,
            expandParent: false,
            data: { ...card.data, chapterId: incomingChapterId },
          },
        ];
      }
    }

    const parentId = remapParentId(card.parentId, existingLanes, mergedLanes);
    const chapterIds = parentId ? chaptersByLane.get(parentId) : undefined;
    const chapterId =
      card.data.chapterId && chapterIds?.includes(card.data.chapterId)
        ? card.data.chapterId
        : (chapterIds?.[0] ?? card.data.chapterId);

    if (parentId && laneIds.has(parentId)) {
      return [
        {
          ...card,
          parentId,
          extent: undefined,
          expandParent: false,
          data: { ...card.data, chapterId },
        },
      ];
    }

    if (!hadLanes) {
      const lane = mergedLanes[0];
      const placed = attachCardToLane(card, lane, {
        x: lane.position.x + CARD_INSET_X,
        y: lane.position.y + CARD_INSET_Y + orphanIndex * CARD_STACK_GAP,
      });
      orphanIndex += 1;
      const firstChapter = chaptersByLane.get(lane.id)?.[0];
      return [
        {
          ...placed,
          extent: undefined,
          data: { ...placed.data, chapterId: chapterId ?? firstChapter },
        },
      ];
    }

    if (parentId && !laneIds.has(parentId)) {
      return [
        releaseCardFromParent(
          { ...card, data: { ...card.data, chapterId } },
          card.position,
        ),
      ];
    }

    return [{ ...card, data: { ...card.data, chapterId } }];
  });

  return {
    nodes: [...mergedLanes, ...cards],
    edges: snapshot.edges,
    freeStories,
    chapterContexts: snapshot.chapterContexts,
  };
}

function keptFreeStories(
  stories: PlotFreeStory[] | undefined,
  rootDocumentIds: Set<string> | null,
  actChapterIds: Set<string>,
) {
  return (stories ?? []).filter((story) => {
    if (actChapterIds.has(story.id)) return false;
    if (rootDocumentIds && !rootDocumentIds.has(story.id)) return false;
    return true;
  });
}

export function folderIdFromLaneId(laneId: string): string | null {
  if (
    laneId === "lane:root" ||
    laneId === FREE_PLOT_LANE_ID ||
    !laneId.startsWith("lane:")
  ) {
    return null;
  }
  return laneId.slice("lane:".length);
}

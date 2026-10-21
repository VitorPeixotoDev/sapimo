import {
  isPlotCardKind,
  isPlotCardNode,
  type PlotCardKind,
  type PlotCardNode,
  type PlotSnapshot,
} from "@/lib/plot/types";

export type SapientePlotCard = {
  id: string;
  kind: PlotCardKind;
  title: string;
  description: string;
};

export type SapientePlotLink = {
  sourceId: string;
  targetId: string;
};

const MAX_CARDS = 24;
const MAX_LINKS = 40;
const MAX_TITLE = 120;
const MAX_DESCRIPTION = 800;

function clip(value: string, max: number) {
  return value.trim().slice(0, max);
}

export function cardsForChapter(
  snapshot: PlotSnapshot,
  chapterId: string,
): PlotCardNode[] {
  return snapshot.nodes.filter(
    (node): node is PlotCardNode =>
      isPlotCardNode(node) && node.data.chapterId === chapterId,
  );
}

export function linksForChapter(snapshot: PlotSnapshot, chapterId: string) {
  const ids = new Set(cardsForChapter(snapshot, chapterId).map((card) => card.id));
  return snapshot.edges.filter(
    (edge) =>
      ids.has(edge.source) &&
      ids.has(edge.target) &&
      edge.source !== edge.target,
  );
}

export function chapterHasCompleteSapienteLinks(
  snapshot: PlotSnapshot,
  chapterId: string,
) {
  const cards = sapientePlotCards(snapshot, chapterId);
  const links = sapientePlotLinks(snapshot, chapterId);
  return hasCompleteSapienteLinks(cards, links);
}

export function hasCompleteSapienteLinks(
  cards: SapientePlotCard[],
  links: SapientePlotLink[],
) {
  const ids = new Set(cards.map((card) => card.id));
  const linked = new Set<string>();

  for (const link of links) {
    if (
      ids.has(link.sourceId) &&
      ids.has(link.targetId) &&
      link.sourceId !== link.targetId
    ) {
      linked.add(link.sourceId);
      linked.add(link.targetId);
    }
  }

  const kinds = new Set(
    cards.filter((card) => linked.has(card.id)).map((card) => card.kind),
  );

  return (
    kinds.has("Personagem") && kinds.has("Cena") && kinds.has("Cenario")
  );
}

export function sapientePlotCards(
  snapshot: PlotSnapshot,
  chapterId: string,
): SapientePlotCard[] {
  return cardsForChapter(snapshot, chapterId)
    .slice(0, MAX_CARDS)
    .map((card) => ({
      id: card.id,
      kind: card.data.type,
      title: clip(card.data.title || PLOT_FALLBACK_TITLE[card.data.type], MAX_TITLE),
      description: clip(card.data.description, MAX_DESCRIPTION),
    }));
}

const PLOT_FALLBACK_TITLE: Record<PlotCardKind, string> = {
  Personagem: "Personagem sem nome",
  Cena: "Cena sem título",
  Cenario: "Cenário sem título",
};

export function sapientePlotLinks(
  snapshot: PlotSnapshot,
  chapterId: string,
): SapientePlotLink[] {
  return linksForChapter(snapshot, chapterId)
    .slice(0, MAX_LINKS)
    .map((edge) => ({
      sourceId: edge.source,
      targetId: edge.target,
    }));
}

export function sanitizeSapientePlotInput(input: {
  cards: unknown;
  links: unknown;
}): { cards: SapientePlotCard[]; links: SapientePlotLink[] } | null {
  if (!Array.isArray(input.cards) || !Array.isArray(input.links)) return null;

  const cards: SapientePlotCard[] = [];
  for (const item of input.cards.slice(0, MAX_CARDS)) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.id !== "string" || !record.id.trim()) continue;
    if (!isPlotCardKind(record.kind)) continue;
    cards.push({
      id: record.id.trim(),
      kind: record.kind,
      title: clip(
        typeof record.title === "string"
          ? record.title
          : PLOT_FALLBACK_TITLE[record.kind],
        MAX_TITLE,
      ),
      description: clip(
        typeof record.description === "string" ? record.description : "",
        MAX_DESCRIPTION,
      ),
    });
  }

  const ids = new Set(cards.map((card) => card.id));
  const links: SapientePlotLink[] = [];
  for (const item of input.links.slice(0, MAX_LINKS)) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.sourceId !== "string" || typeof record.targetId !== "string") {
      continue;
    }
    if (!ids.has(record.sourceId) || !ids.has(record.targetId)) continue;
    if (record.sourceId === record.targetId) continue;
    links.push({
      sourceId: record.sourceId,
      targetId: record.targetId,
    });
  }

  if (cards.length === 0) return null;
  return { cards, links };
}

export function chapterStoryContext(
  snapshot: PlotSnapshot | null | undefined,
  chapterId: string,
) {
  if (!snapshot) return "";
  const free =
    snapshot.freeStories?.find((story) => story.id === chapterId)?.context ??
    "";
  if (free.trim()) return free.trim();
  return (
    snapshot.chapterContexts
      ?.find((item) => item.id === chapterId)
      ?.context.trim() ?? ""
  );
}

export function chapterPlotFingerprint(
  snapshot: PlotSnapshot,
  chapterId: string,
  authors?: string[],
  style?: { genre?: string; tones?: string[] },
) {
  const cards = sapientePlotCards(snapshot, chapterId)
    .map((card) =>
      [card.id, card.kind, card.title, card.description].join("\u001f"),
    )
    .sort()
    .join("\n");
  const links = sapientePlotLinks(snapshot, chapterId)
    .map((link) =>
      [link.sourceId, link.targetId].sort().join("\u001f"),
    )
    .sort()
    .join("\n");
  const plot = `${cards}#${links}#${chapterStoryContext(snapshot, chapterId)}`;
  const names = (authors ?? [])
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("\u001e");
  const tones = (style?.tones ?? [])
    .map((tone) => tone.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join(",");
  const styleKey = style?.genre ? `${style.genre}:${tones}` : "";
  return [plot, names && `@${names}`, styleKey && `*${styleKey}`]
    .filter(Boolean)
    .join("")
    .replaceAll("\u0000", "");
}


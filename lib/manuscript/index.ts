import type { JSONContent } from "@tiptap/react";
import { EMPTY_DOCUMENT_CONTENT, type DocumentContent } from "@/lib/documents/types";
import type { ProjectTemplate } from "@/lib/manuscript/types";
import type {
  ManuscriptContent,
  ManuscriptDocumentNode,
  ManuscriptFolderNode,
  ManuscriptLayout,
  ManuscriptNode,
  ManuscriptStructure,
  ManuscriptStructureDocumentNode,
  ManuscriptStructureFolderNode,
  ManuscriptStructureNode,
  TemplateNode,
} from "@/lib/manuscript/types";

export {
  getProjectTemplate,
  getStyleTemplates,
  getTemplateStyle,
  isTemplateId,
  PROJECT_TEMPLATES,
  TEMPLATE_STYLES,
} from "@/lib/manuscript/templates";

export type {
  ManuscriptContent,
  ManuscriptDocumentNode,
  ManuscriptFolderNode,
  ManuscriptLayout,
  ManuscriptNode,
  ManuscriptStructure,
  ManuscriptStructureDocumentNode,
  ManuscriptStructureFolderNode,
  ManuscriptStructureNode,
  ProjectTemplate,
  TemplateNode,
} from "@/lib/manuscript/types";

export function isManuscriptContent(
  value: unknown,
): value is ManuscriptContent {
  if (!value || typeof value !== "object") return false;
  const candidate = value as ManuscriptContent;
  return candidate.kind === "manuscript" && Array.isArray(candidate.nodes);
}

export function htmlToDoc(html: string): JSONContent {
  const blocks: JSONContent[] = [];
  const pattern = /<(h1|p)>([\s\S]*?)<\/\1>/gi;

  for (const match of html.matchAll(pattern)) {
    const tag = match[1]?.toLowerCase();
    const text = decodeHtml(stripTags(match[2] ?? "")).trim();
    if (tag === "h1") {
      blocks.push({
        type: "heading",
        attrs: { level: 1 },
        content: text ? [{ type: "text", text }] : [],
      });
      continue;
    }

    blocks.push({
      type: "paragraph",
      content: text ? [{ type: "text", text }] : [],
    });
  }

  return blocks.length > 0
    ? { type: "doc", content: blocks }
    : EMPTY_DOCUMENT_CONTENT;
}

export function findDocumentNode(
  nodes: ManuscriptNode[],
  nodeId: string,
): ManuscriptDocumentNode | null {
  for (const node of nodes) {
    if (node.type === "document" && node.id === nodeId) return node;
    if (node.type === "folder") {
      const found = findDocumentNode(node.children, nodeId);
      if (found) return found;
    }
  }

  return null;
}

export function findFirstDocument(
  nodes: ManuscriptNode[],
): ManuscriptDocumentNode | null {
  for (const node of nodes) {
    if (node.type === "document") return node;
    if (node.type === "folder") {
      const found = findFirstDocument(node.children);
      if (found) return found;
    }
  }

  return null;
}

const MAX_CHAPTER_TITLE = 180;

function normalizeNodeTitle(title: string, type: "document" | "folder") {
  const trimmed = title.trim().replace(/\s+/g, " ").slice(0, MAX_CHAPTER_TITLE);
  if (trimmed) return trimmed;
  return type === "document" ? "" : "Sem título";
}
const MAX_ACT_LABEL = 40;
const MAX_STRUCTURE_NODES = 500;

export function isFreeLayout(
  value: { layout?: ManuscriptLayout | string } | null | undefined,
) {
  return value?.layout === "free";
}

function asLayout(value: unknown): ManuscriptLayout {
  return value === "free" ? "free" : "prestructured";
}

function asActLabel(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().slice(0, MAX_ACT_LABEL);
  return normalized || undefined;
}

export function collectFolderIds(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (node.type === "folder") {
      ids.push(node.id, ...collectFolderIds(node.children));
    }
  }
  return ids;
}

export function collectDocumentIds(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (node.type === "document") {
      ids.push(node.id);
    } else {
      ids.push(...collectDocumentIds(node.children));
    }
  }
  return ids;
}

export function collectDocumentTitles(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
): Map<string, string> {
  const titles = new Map<string, string>();
  for (const node of nodes) {
    if (node.type === "document") {
      titles.set(node.id, node.title);
    } else {
      for (const [id, title] of collectDocumentTitles(node.children)) {
        titles.set(id, title);
      }
    }
  }
  return titles;
}

export function collectNodeTitles(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
): Map<string, string> {
  const titles = new Map<string, string>();
  for (const node of nodes) {
    titles.set(node.id, displayFolderTitle(node));
    if (node.type === "folder") {
      for (const [id, title] of collectNodeTitles(node.children)) {
        titles.set(id, title);
      }
    }
  }
  return titles;
}

export function displayFolderTitle(
  node: ManuscriptNode | ManuscriptStructureNode,
) {
  if (node.type !== "folder") return node.title;
  const actLabel = asActLabel(node.actLabel);
  return actLabel ? `${actLabel}: ${node.title}` : node.title;
}

export function findParentFolder(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
  nodeId: string,
): Extract<
  ManuscriptNode | ManuscriptStructureNode,
  { type: "folder" }
> | null {
  for (const node of nodes) {
    if (node.type !== "folder") continue;
    if (node.children.some((child) => child.id === nodeId)) return node;
    const nested = findParentFolder(node.children, nodeId);
    if (nested) return nested;
  }
  return null;
}

export function findFolderById(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
  folderId: string,
): Extract<
  ManuscriptNode | ManuscriptStructureNode,
  { type: "folder" }
> | null {
  for (const node of nodes) {
    if (node.type === "folder" && node.id === folderId) return node;
    if (node.type === "folder") {
      const found = findFolderById(node.children, folderId);
      if (found) return found;
    }
  }
  return null;
}

export function toStructure(manuscript: ManuscriptContent): ManuscriptStructure {
  return {
    kind: "manuscript",
    templateId: manuscript.templateId,
    layout: asLayout(manuscript.layout),
    activeNodeId: manuscript.activeNodeId,
    nodes: stripNodeContent(manuscript.nodes),
  };
}

export function fromStoredManuscript(
  structure: ManuscriptStructure,
  chapters: Record<string, JSONContent>,
): ManuscriptContent {
  const nodes = applyChapterContents(structure.nodes, chapters);
  const active =
    findDocumentNode(nodes, structure.activeNodeId) ?? findFirstDocument(nodes);

  return {
    kind: "manuscript",
    templateId: structure.templateId || "freeform",
    layout: asLayout(structure.layout),
    activeNodeId: active?.id ?? structure.activeNodeId,
    nodes,
  };
}

export function collectChapterRecords(
  nodes: ManuscriptNode[],
): { id: string; content: JSONContent }[] {
  const records: { id: string; content: JSONContent }[] = [];
  for (const node of nodes) {
    if (node.type === "document") {
      records.push({ id: node.id, content: node.content });
    } else {
      records.push(...collectChapterRecords(node.children));
    }
  }
  return records;
}

export function sanitizeStructure(value: unknown): ManuscriptStructure | null {
  if (!isManuscriptStructureShape(value)) return null;

  const nodes = stripNodeContent(value.nodes);
  if (collectDocumentIds(nodes).length > MAX_STRUCTURE_NODES) return null;

  const activeNodeId =
    typeof value.activeNodeId === "string" && value.activeNodeId.trim()
      ? value.activeNodeId
      : (collectDocumentIds(nodes)[0] ?? "");

  return {
    kind: "manuscript",
    templateId:
      typeof value.templateId === "string" && value.templateId.trim()
        ? value.templateId
        : "freeform",
    layout: asLayout(
      "layout" in value ? (value as ManuscriptStructure).layout : undefined,
    ),
    activeNodeId,
    nodes,
  };
}

function isManuscriptStructureShape(
  value: unknown,
): value is ManuscriptStructure {
  if (!value || typeof value !== "object") return false;
  const candidate = value as ManuscriptStructure;
  return candidate.kind === "manuscript" && Array.isArray(candidate.nodes);
}

function stripNodeContent(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
): ManuscriptStructureNode[] {
  return nodes.map((node) => {
    const title = normalizeNodeTitle(
      typeof node.title === "string" ? node.title : "",
      node.type === "folder" ? "folder" : "document",
    );

    if (node.type === "folder") {
      const actLabel = asActLabel(
        "actLabel" in node ? node.actLabel : undefined,
      );
      return {
        id: node.id,
        type: "folder" as const,
        title,
        ...(actLabel ? { actLabel } : {}),
        children: stripNodeContent(node.children ?? []),
      };
    }

    return {
      id: node.id,
      type: "document" as const,
      title,
    };
  });
}

function applyChapterContents(
  nodes: ManuscriptStructureNode[],
  chapters: Record<string, JSONContent>,
): ManuscriptNode[] {
  return nodes.map((node) => {
    if (node.type === "folder") {
      const actLabel = asActLabel(node.actLabel);
      return {
        id: node.id,
        type: "folder" as const,
        title: node.title,
        ...(actLabel ? { actLabel } : {}),
        children: applyChapterContents(node.children, chapters),
      };
    }

    return {
      id: node.id,
      type: "document" as const,
      title: node.title,
      content: chapters[node.id] ?? EMPTY_DOCUMENT_CONTENT,
    };
  });
}

export function updateNodeContent(
  manuscript: ManuscriptContent,
  nodeId: string,
  content: JSONContent,
): ManuscriptContent {
  return {
    ...manuscript,
    nodes: mapNodes(manuscript.nodes, (node) => {
      if (node.type === "document" && node.id === nodeId) {
        return { ...node, content };
      }
      return node;
    }),
  };
}

export function renameNode(
  manuscript: ManuscriptContent,
  nodeId: string,
  title: string,
): ManuscriptContent {
  return {
    ...manuscript,
    nodes: mapNodes(manuscript.nodes, (node) => {
      if (node.id !== nodeId) return node;
      return {
        ...node,
        title: normalizeNodeTitle(title, node.type),
      };
    }),
  };
}

export function renameStructureNode(
  structure: ManuscriptStructure,
  nodeId: string,
  title: string,
): ManuscriptStructure {
  return {
    ...structure,
    nodes: mapStructureNodes(structure.nodes, (node) =>
      node.id === nodeId
        ? { ...node, title: normalizeNodeTitle(title, node.type) }
        : node,
    ),
  };
}

export function addStructureChapter(
  structure: ManuscriptStructure,
  folderId: string | null,
): { structure: ManuscriptStructure; node: ManuscriptStructureDocumentNode } | null {
  const siblings = folderId
    ? findStructureFolder(structure.nodes, folderId)?.children
    : structure.nodes;

  if (!siblings) return null;

  const index = siblings.filter((node) => node.type === "document").length + 1;
  const node: ManuscriptStructureDocumentNode = {
    id: crypto.randomUUID(),
    type: "document",
    title: `${index}. Novo capítulo`,
  };

  const nodes = folderId
    ? mapStructureNodes(structure.nodes, (current) => {
        if (current.type === "folder" && current.id === folderId) {
          return { ...current, children: [...current.children, node] };
        }
        return current;
      })
    : [...structure.nodes, node];

  return {
    structure: {
      ...structure,
      nodes,
      activeNodeId: node.id,
    },
    node,
  };
}

export function findStructureFolder(
  nodes: ManuscriptStructureNode[],
  folderId: string,
): ManuscriptStructureFolderNode | null {
  for (const node of nodes) {
    if (node.type === "folder" && node.id === folderId) return node;
    if (node.type === "folder") {
      const found = findStructureFolder(node.children, folderId);
      if (found) return found;
    }
  }

  return null;
}

function mapStructureNodes(
  nodes: ManuscriptStructureNode[],
  mapper: (node: ManuscriptStructureNode) => ManuscriptStructureNode,
): ManuscriptStructureNode[] {
  return nodes.map((node) => {
    const next = mapper(node);
    if (next.type === "folder") {
      return { ...next, children: mapStructureNodes(next.children, mapper) };
    }
    return next;
  });
}

export function addDocumentNode(
  manuscript: ManuscriptContent,
  folderId: string | null,
): { manuscript: ManuscriptContent; node: ManuscriptDocumentNode } | null {
  const siblings = folderId
    ? findFolder(manuscript.nodes, folderId)?.children
    : manuscript.nodes;

  if (!siblings) return null;

  const index = siblings.filter((node) => node.type === "document").length + 1;
  const node: ManuscriptDocumentNode = {
    id: crypto.randomUUID(),
    type: "document",
    title: `${index}. Novo capítulo`,
    content: EMPTY_DOCUMENT_CONTENT,
  };

  const nodes = folderId
    ? mapNodes(manuscript.nodes, (current) => {
        if (current.type === "folder" && current.id === folderId) {
          return { ...current, children: [...current.children, node] };
        }
        return current;
      })
    : [...manuscript.nodes, node];

  return {
    manuscript: {
      ...manuscript,
      nodes,
      activeNodeId: node.id,
    },
    node,
  };
}

export function findFolder(
  nodes: ManuscriptNode[],
  folderId: string,
): Extract<ManuscriptNode, { type: "folder" }> | null {
  for (const node of nodes) {
    if (node.type === "folder" && node.id === folderId) return node;
    if (node.type === "folder") {
      const found = findFolder(node.children, folderId);
      if (found) return found;
    }
  }

  return null;
}

export function toManuscript(content: DocumentContent): ManuscriptContent {
  if (isManuscriptContent(content)) {
    const active =
      findDocumentNode(content.nodes, content.activeNodeId) ??
      findFirstDocument(content.nodes);

    return {
      ...content,
      layout: asLayout(content.layout),
      activeNodeId: active?.id ?? content.activeNodeId,
    };
  }

  const nodeId = crypto.randomUUID();

  return {
    kind: "manuscript",
    templateId: "freeform",
    layout: "prestructured",
    activeNodeId: nodeId,
    nodes: [
      {
        id: nodeId,
        type: "document",
        title: "Texto",
        content: asJSONContent(content),
      },
    ],
  };
}

export function getActiveDocument(
  manuscript: ManuscriptContent,
): ManuscriptDocumentNode | null {
  return (
    findDocumentNode(manuscript.nodes, manuscript.activeNodeId) ??
    findFirstDocument(manuscript.nodes)
  );
}

export function instantiateTemplate(template: ProjectTemplate): ManuscriptContent {
  const nodes = template.nodes.map(instantiateNode);
  const first = findFirstDocument(nodes);

  if (!first) {
    throw new Error("O modelo não tem nenhum texto para abrir.");
  }

  return {
    kind: "manuscript",
    templateId: template.template_id,
    layout: "prestructured",
    activeNodeId: first.id,
    nodes,
  };
}

export function instantiateFreeManuscript(
  template: ProjectTemplate,
): ManuscriptContent {
  const chapter: ManuscriptDocumentNode = {
    id: crypto.randomUUID(),
    type: "document",
    title: "1. Novo capítulo",
    content: EMPTY_DOCUMENT_CONTENT,
  };
  const section: ManuscriptFolderNode = {
    id: crypto.randomUUID(),
    type: "folder",
    title: "Seção 1",
    children: [chapter],
  };

  return {
    kind: "manuscript",
    templateId: template.template_id,
    layout: "free",
    activeNodeId: chapter.id,
    nodes: [section],
  };
}

export function addFolderNode(
  manuscript: ManuscriptContent,
): { manuscript: ManuscriptContent; folder: ManuscriptFolderNode; node: ManuscriptDocumentNode } | null {
  const index =
    manuscript.nodes.filter((node) => node.type === "folder").length + 1;
  const chapter: ManuscriptDocumentNode = {
    id: crypto.randomUUID(),
    type: "document",
    title: "1. Novo capítulo",
    content: EMPTY_DOCUMENT_CONTENT,
  };
  const folder: ManuscriptFolderNode = {
    id: crypto.randomUUID(),
    type: "folder",
    title: `Seção ${index}`,
    children: [chapter],
  };

  return {
    manuscript: {
      ...manuscript,
      nodes: [...manuscript.nodes, folder],
      activeNodeId: chapter.id,
    },
    folder,
    node: chapter,
  };
}

export function collectActLabels(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
  exceptFolderId?: string,
): string[] {
  const labels: string[] = [];
  for (const node of nodes) {
    if (node.type !== "folder") continue;
    if (node.id !== exceptFolderId) {
      const label =
        "actLabel" in node && typeof node.actLabel === "string"
          ? node.actLabel.trim()
          : "";
      if (label) labels.push(label);
    }
    labels.push(...collectActLabels(node.children, exceptFolderId));
  }
  return labels;
}

export function parseActNumber(label: string | undefined): number | null {
  if (!label) return null;
  const trimmed = label.trim();
  const arabic = trimmed.match(/^ato\s+(\d+)$/i);
  if (arabic) {
    const n = Number(arabic[1]);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
  const roman = trimmed.match(
    /^ato\s+(viii|vii|iii|ii|iv|ix|vi|i|v)$/i,
  );
  if (!roman) return null;
  const map: Record<string, number> = {
    i: 1,
    ii: 2,
    iii: 3,
    iv: 4,
    v: 5,
    vi: 6,
    vii: 7,
    viii: 8,
    ix: 9,
  };
  return map[roman[1].toLowerCase()] ?? null;
}

export function formatActLabel(n: number): string {
  return `Ato ${n}`;
}

function actKey(label: string): string {
  const n = parseActNumber(label);
  return n ? `n:${n}` : `s:${label.trim().toLowerCase()}`;
}

export function isActLabelTaken(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
  label: string,
  exceptFolderId?: string,
): boolean {
  const key = actKey(label);
  return collectActLabels(nodes, exceptFolderId).some((item) => actKey(item) === key);
}

export function setFolderActLabel(
  manuscript: ManuscriptContent,
  folderId: string,
  actLabel: string | null,
): ManuscriptContent {
  const parsed = parseActNumber(actLabel ?? undefined);
  const normalized = parsed
    ? formatActLabel(parsed)
    : asActLabel(actLabel ?? undefined);
  if (normalized && isActLabelTaken(manuscript.nodes, normalized, folderId)) {
    return manuscript;
  }
  return {
    ...manuscript,
    nodes: mapNodes(manuscript.nodes, (node) => {
      if (node.type === "folder" && node.id === folderId) {
        const next = { ...node };
        if (normalized) next.actLabel = normalized;
        else delete next.actLabel;
        return next;
      }
      return node;
    }),
  };
}

export function deleteStructureNode(
  structure: ManuscriptStructure,
  nodeId: string,
): ManuscriptStructure | null {
  const node = findNode(structure.nodes, nodeId);
  if (!node) return null;

  const removing = new Set<string>([nodeId]);
  if (node.type === "folder") {
    for (const id of collectDocumentIds(node.children)) removing.add(id);
    for (const id of collectFolderIds(node.children)) removing.add(id);
  }

  const remainingDocs = collectDocumentIds(structure.nodes).filter(
    (id) => !removing.has(id),
  );
  if (remainingDocs.length === 0) return null;

  const { nodes, removed } = removeStructureNode(structure.nodes, nodeId);
  if (!removed) return null;

  const activeNodeId = remainingDocs.includes(structure.activeNodeId)
    ? structure.activeNodeId
    : remainingDocs[0];

  return { ...structure, nodes, activeNodeId };
}

function removeStructureNode(
  nodes: ManuscriptStructureNode[],
  nodeId: string,
): { nodes: ManuscriptStructureNode[]; removed: ManuscriptStructureNode | null } {
  const index = nodes.findIndex((node) => node.id === nodeId);
  if (index >= 0) {
    const next = nodes.slice();
    const [removed] = next.splice(index, 1);
    return { nodes: next, removed: removed ?? null };
  }

  let removed: ManuscriptStructureNode | null = null;
  const next = nodes.map((node) => {
    if (removed || node.type !== "folder") return node;
    const nested = removeStructureNode(node.children, nodeId);
    if (!nested.removed) return node;
    removed = nested.removed;
    return { ...node, children: nested.nodes };
  });

  return { nodes: next, removed };
}

export function deleteNode(
  manuscript: ManuscriptContent,
  nodeId: string,
): ManuscriptContent | null {
  const node = findNode(manuscript.nodes, nodeId);
  if (!node) return null;

  const removing = new Set<string>([nodeId]);
  if (node.type === "folder") {
    for (const id of collectDocumentIds(node.children)) removing.add(id);
    for (const id of collectFolderIds(node.children)) removing.add(id);
  }

  const remainingDocs = collectDocumentIds(manuscript.nodes).filter(
    (id) => !removing.has(id),
  );
  if (remainingDocs.length === 0) return null;

  const { nodes, removed } = removeNode(manuscript.nodes, nodeId);
  if (!removed) return null;

  const activeNodeId = remainingDocs.includes(manuscript.activeNodeId)
    ? manuscript.activeNodeId
    : remainingDocs[0];

  return { ...manuscript, nodes, activeNodeId };
}

export type OutlineDropWhere = "before" | "after" | "inside";

export function findNode(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
  nodeId: string,
): ManuscriptNode | ManuscriptStructureNode | null {
  for (const node of nodes) {
    if (node.id === nodeId) return node;
    if (node.type === "folder") {
      const found = findNode(node.children, nodeId);
      if (found) return found;
    }
  }
  return null;
}

export function findNodeLocation(
  nodes: Array<ManuscriptNode | ManuscriptStructureNode>,
  nodeId: string,
  parentId: string | null = null,
): { parentId: string | null; index: number } | null {
  const index = nodes.findIndex((node) => node.id === nodeId);
  if (index >= 0) return { parentId, index };

  for (const node of nodes) {
    if (node.type !== "folder") continue;
    const found = findNodeLocation(node.children, nodeId, node.id);
    if (found) return found;
  }

  return null;
}

export function resolveOutlineDrop(
  nodes: ManuscriptNode[],
  targetId: string,
  where: OutlineDropWhere,
): { parentId: string | null; index: number } | null {
  if (where === "inside") {
    const target = findNode(nodes, targetId);
    if (!target || target.type !== "folder") return null;
    return { parentId: target.id, index: target.children.length };
  }

  const location = findNodeLocation(nodes, targetId);
  if (!location) return null;
  return {
    parentId: location.parentId,
    index: where === "before" ? location.index : location.index + 1,
  };
}

export function moveNode(
  manuscript: ManuscriptContent,
  nodeId: string,
  parentId: string | null,
  index: number,
): ManuscriptContent | null {
  const node = findNode(manuscript.nodes, nodeId);
  if (!node || (node.type === "folder" && parentId !== null)) return null;
  if (parentId === nodeId) return null;

  const source = findNodeLocation(manuscript.nodes, nodeId);
  if (!source) return null;

  let nextIndex = Math.max(0, index);
  if (source.parentId === parentId) {
    if (source.index === nextIndex || source.index + 1 === nextIndex) {
      return manuscript;
    }
    if (source.index < nextIndex) nextIndex -= 1;
  }

  const { nodes: without, removed } = removeNode(manuscript.nodes, nodeId);
  if (!removed) return null;

  const nodes = insertNode(without, parentId, nextIndex, removed);
  if (!nodes) return null;

  return { ...manuscript, nodes };
}

function removeNode(
  nodes: ManuscriptNode[],
  nodeId: string,
): { nodes: ManuscriptNode[]; removed: ManuscriptNode | null } {
  const index = nodes.findIndex((node) => node.id === nodeId);
  if (index >= 0) {
    const next = nodes.slice();
    const [removed] = next.splice(index, 1);
    return { nodes: next, removed: removed ?? null };
  }

  let removed: ManuscriptNode | null = null;
  const next = nodes.map((node) => {
    if (removed || node.type !== "folder") return node;
    const nested = removeNode(node.children, nodeId);
    if (!nested.removed) return node;
    removed = nested.removed;
    return { ...node, children: nested.nodes };
  });

  return { nodes: next, removed };
}

function insertNode(
  nodes: ManuscriptNode[],
  parentId: string | null,
  index: number,
  node: ManuscriptNode,
): ManuscriptNode[] | null {
  if (parentId === null) {
    const next = nodes.slice();
    next.splice(Math.max(0, Math.min(index, next.length)), 0, node);
    return next;
  }

  let inserted = false;
  const next = nodes.map((current) => {
    if (inserted) return current;
    if (current.type === "folder" && current.id === parentId) {
      inserted = true;
      const children = current.children.slice();
      children.splice(Math.max(0, Math.min(index, children.length)), 0, node);
      return { ...current, children };
    }
    if (current.type === "folder") {
      const children = insertNode(current.children, parentId, index, node);
      if (!children) return current;
      inserted = true;
      return { ...current, children };
    }
    return current;
  });

  return inserted ? next : null;
}

function instantiateNode(node: TemplateNode): ManuscriptNode {
  if (node.type === "folder") {
    return {
      id: crypto.randomUUID(),
      type: "folder",
      title: node.title,
      children: node.children.map(instantiateNode),
    };
  }

  return {
    id: crypto.randomUUID(),
    type: "document",
    title: node.title,
    content: htmlToDoc(node.content),
  };
}

function mapNodes(
  nodes: ManuscriptNode[],
  mapper: (node: ManuscriptNode) => ManuscriptNode,
): ManuscriptNode[] {
  let changed = false;
  const next = nodes.map((node) => {
    const mapped = mapper(node);
    if (mapped.type === "folder") {
      const children = mapNodes(mapped.children, mapper);
      if (mapped === node && children === mapped.children) return node;
      changed = true;
      return children === mapped.children ? mapped : { ...mapped, children };
    }
    if (mapped !== node) changed = true;
    return mapped;
  });
  return changed ? next : nodes;
}

function asJSONContent(content: Exclude<DocumentContent, ManuscriptContent>): JSONContent {
  if (typeof content !== "string") {
    return content.type ? content : EMPTY_DOCUMENT_CONTENT;
  }

  try {
    const parsed = JSON.parse(content) as unknown;
    if (parsed && typeof parsed === "object" && "type" in parsed) {
      return parsed as JSONContent;
    }
  } catch {
    return htmlToDoc(content);
  }

  return htmlToDoc(content);
}

function stripTags(value: string) {
  return value.replace(/<[^>]+>/g, "");
}

function decodeHtml(value: string) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

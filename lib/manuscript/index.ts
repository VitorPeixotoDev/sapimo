import type { JSONContent } from "@tiptap/react";
import { EMPTY_DOCUMENT_CONTENT, type DocumentContent } from "@/lib/documents/types";
import type { ProjectTemplate } from "@/lib/manuscript/types";
import type {
  ManuscriptContent,
  ManuscriptDocumentNode,
  ManuscriptNode,
  ManuscriptStructure,
  ManuscriptStructureDocumentNode,
  ManuscriptStructureFolderNode,
  ManuscriptStructureNode,
  TemplateNode,
} from "@/lib/manuscript/types";

export {
  getProjectTemplate,
  isTemplateId,
  PROJECT_TEMPLATES,
} from "@/lib/manuscript/templates";

export type {
  ManuscriptContent,
  ManuscriptDocumentNode,
  ManuscriptFolderNode,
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
const MAX_STRUCTURE_NODES = 500;

export function collectFolderIds(nodes: ManuscriptNode[]): string[] {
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

export function toStructure(manuscript: ManuscriptContent): ManuscriptStructure {
  return {
    kind: "manuscript",
    templateId: manuscript.templateId,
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
    const title =
      typeof node.title === "string" && node.title.trim()
        ? node.title.trim().slice(0, MAX_CHAPTER_TITLE)
        : "Sem título";

    if (node.type === "folder") {
      return {
        id: node.id,
        type: "folder" as const,
        title,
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
      return {
        id: node.id,
        type: "folder" as const,
        title: node.title,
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
  const normalized = title.trim().slice(0, MAX_CHAPTER_TITLE) || "Sem título";
  return {
    ...manuscript,
    nodes: mapNodes(manuscript.nodes, (node) => {
      if (node.id === nodeId) return { ...node, title: normalized };
      return node;
    }),
  };
}

export function renameStructureNode(
  structure: ManuscriptStructure,
  nodeId: string,
  title: string,
): ManuscriptStructure {
  const normalized = title.trim().slice(0, MAX_CHAPTER_TITLE) || "Sem título";
  return {
    ...structure,
    nodes: mapStructureNodes(structure.nodes, (node) =>
      node.id === nodeId ? { ...node, title: normalized } : node,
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
      activeNodeId: active?.id ?? content.activeNodeId,
    };
  }

  const nodeId = crypto.randomUUID();

  return {
    kind: "manuscript",
    templateId: "freeform",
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
    activeNodeId: first.id,
    nodes,
  };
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
  return nodes.map((node) => {
    const next = mapper(node);
    if (next.type === "folder") {
      return { ...next, children: mapNodes(next.children, mapper) };
    }
    return next;
  });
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

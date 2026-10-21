import type { JSONContent } from "@tiptap/react";
import { SAPIENTE_NODE_NAME } from "@/lib/sapiente/constants";

export type SapienteBriefingResult = {
  briefing: string;
  tone: string;
  rhythm: string;
  continuations: string[];
};

function paragraph(text: string): JSONContent {
  const trimmed = text.trim();
  return {
    type: "paragraph",
    content: trimmed ? [{ type: "text", text: trimmed }] : [],
  };
}

function heading(text: string, level: 2 | 3 = 2): JSONContent {
  return {
    type: "heading",
    attrs: { level },
    content: [{ type: "text", text }],
  };
}

function paragraphsFromText(text: string): JSONContent[] {
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) return [paragraph("")];

  return blocks.flatMap((block) =>
    block.split("\n").map((line) => paragraph(line)),
  );
}

export function sapienteBriefingNode(
  result: SapienteBriefingResult,
): JSONContent {
  const continuations = result.continuations
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);

  return {
    type: SAPIENTE_NODE_NAME,
    attrs: { collapsed: false },
    content: [
      heading("O que acontece neste capítulo"),
      ...paragraphsFromText(result.briefing),
      heading("Tom"),
      ...paragraphsFromText(result.tone),
      heading("Ritmo"),
      ...paragraphsFromText(result.rhythm),
      heading("Possibilidades de continuidade"),
      ...continuations.map((item, index) => paragraph(`${index + 1}. ${item}`)),
    ],
  };
}

function isEmptyParagraph(node: JSONContent) {
  if (node.type !== "paragraph") return false;
  if (!node.content || node.content.length === 0) return true;
  return node.content.every((child) => !child.text?.trim());
}

export function findSapienteBriefing(
  doc: JSONContent | null | undefined,
): JSONContent | null {
  const node = Array.isArray(doc?.content)
    ? doc.content.find((item) => item.type === SAPIENTE_NODE_NAME)
    : undefined;
  return node ?? null;
}

export function sapienteBriefingCollapsed(
  doc: JSONContent | null | undefined,
): boolean | null {
  const node = findSapienteBriefing(doc);
  if (!node) return null;
  return Boolean(node.attrs?.collapsed);
}

export function continuationsFromBriefing(
  node: JSONContent | null | undefined,
): string[] {
  const blocks = Array.isArray(node?.content) ? node.content : [];
  let inSection = false;
  const items: string[] = [];
  for (const block of blocks) {
    const text = textFromSapienteNode(block).trim();
    if (block.type === "heading") {
      inSection = text === "Possibilidades de continuidade";
      continue;
    }
    if (!inSection || block.type !== "paragraph" || !text) continue;
    const path = text.replace(/^\d+\.\s*/, "").trim();
    if (path) items.push(path);
  }
  return items;
}

export function textFromSapienteNode(node: JSONContent | null | undefined): string {
  if (!node) return "";
  if (typeof node.text === "string") return node.text;
  if (!Array.isArray(node.content)) return "";
  return node.content.map((child) => textFromSapienteNode(child)).join("");
}

export function applySapienteCollapsed(
  doc: JSONContent,
  collapsed: boolean,
): JSONContent {
  const content = Array.isArray(doc.content) ? doc.content : [];
  return {
    ...doc,
    type: "doc",
    content: content.map((node) =>
      node.type === SAPIENTE_NODE_NAME
        ? { ...node, attrs: { ...node.attrs, collapsed } }
        : node,
    ),
  };
}

export function upsertSapienteBriefing(
  doc: JSONContent | null | undefined,
  briefing: JSONContent,
): JSONContent {
  const existing = Array.isArray(doc?.content) ? doc.content : [];
  const rest = existing.filter((node) => node.type !== SAPIENTE_NODE_NAME);
  const withoutEmptyLead = rest.filter((node, index) => {
    if (index !== 0) return true;
    return !isEmptyParagraph(node);
  });
  return {
    type: "doc",
    content: [
      {
        ...briefing,
        attrs: { ...briefing.attrs, collapsed: false },
      },
      ...withoutEmptyLead,
      ...(withoutEmptyLead.length === 0 ? [paragraph("")] : []),
    ],
  };
}

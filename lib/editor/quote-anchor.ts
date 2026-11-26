import type { JSONContent } from "@tiptap/react";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { SAPIENTE_NODE_NAME, STRUCTURE_SKELETON_NODE } from "@/lib/sapiente/constants";
import { contentToParagraphs } from "@/lib/tasting/content";
import {
  collectDocumentIds,
  findDocumentNode,
  findFolderById,
} from "@/lib/manuscript";
import type { ManuscriptNode } from "@/lib/manuscript/types";

export type QuoteMatch = {
  from: number;
  to: number;
};

function normalizePassage(value: string) {
  return value.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-BR");
}

function passageText(content: JSONContent) {
  return normalizePassage(contentToParagraphs(content).join(" "));
}

export function chapterForBetaQuote(
  nodes: ManuscriptNode[],
  tastingChapterId: string,
  quote: string,
) {
  const needle = normalizePassage(quote);
  const direct = findDocumentNode(nodes, tastingChapterId);
  if (direct && (!needle || passageText(direct.content).includes(needle))) {
    return direct.id;
  }

  const folder = findFolderById(nodes, tastingChapterId);
  const ids = folder ? collectDocumentIds(folder.children) : collectDocumentIds(nodes);
  if (needle) {
    for (const id of ids) {
      const node = findDocumentNode(nodes, id);
      if (node && passageText(node.content).includes(needle)) return node.id;
    }
  }

  if (direct) return direct.id;
  return ids[0] ?? null;
}

export function locateQuote(doc: ProseMirrorNode, quote: string): QuoteMatch | null {
  const needle = normalizePassage(quote);
  if (!needle) return null;

  let built = "";
  const positions: number[] = [];

  doc.descendants((node, pos) => {
    if (node.type.name === SAPIENTE_NODE_NAME || node.type.name === STRUCTURE_SKELETON_NODE) {
      return false;
    }
    if (node.isText && node.text) {
      for (let index = 0; index < node.text.length; index += 1) {
        const char = node.text[index] ?? "";
        if (/\s/.test(char)) {
          if (built.length > 0 && !built.endsWith(" ")) {
            built += " ";
            positions.push(pos + index);
          }
          continue;
        }
        built += char.toLocaleLowerCase("pt-BR");
        positions.push(pos + index);
      }
      return false;
    }
    if (node.type.name === "hardBreak") {
      if (built.length > 0 && !built.endsWith(" ")) {
        built += " ";
        positions.push(pos);
      }
      return false;
    }

    if (node.isBlock && node.type.name !== "doc" && built.length > 0 && !built.endsWith(" ")) {
      built += " ";
      positions.push(pos + 1);
    }
  });

  const start = built.indexOf(needle);
  if (start < 0) return null;
  const from = positions[start];
  const last = positions[start + needle.length - 1];
  if (from == null || last == null) return null;
  return { from, to: last + 1 };
}

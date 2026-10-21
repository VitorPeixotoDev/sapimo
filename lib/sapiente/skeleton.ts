import type { JSONContent } from "@tiptap/react";
import { SAPIENTE_NODE_NAME, STRUCTURE_SKELETON_NODE } from "@/lib/sapiente/constants";

export function insertStructureSkeleton(
  doc: JSONContent | null | undefined,
  suggestion: string,
): JSONContent {
  const text = suggestion.replaceAll("\u0000", "").replace(/\s+/g, " ").trim();
  const current = Array.isArray(doc?.content) ? doc.content : [];
  const rest = current.filter((node) => node.type !== STRUCTURE_SKELETON_NODE);
  if (!text) {
    return {
      type: "doc",
      content: rest.length > 0 ? rest : [{ type: "paragraph" }],
    };
  }

  const skeleton: JSONContent = {
    type: STRUCTURE_SKELETON_NODE,
    attrs: { text, collapsed: false },
  };
  let index = 0;
  if (rest[0]?.type === SAPIENTE_NODE_NAME) index = 1;
  if (rest[index]?.type === "heading") index += 1;
  const content = rest.slice();
  content.splice(index, 0, skeleton);
  return { type: "doc", content };
}

export function readStructureSkeleton(doc: JSONContent | null | undefined) {
  const blocks = Array.isArray(doc?.content) ? doc.content : [];
  const node = blocks.find((item) => item.type === STRUCTURE_SKELETON_NODE);
  if (!node) return null;
  const text = String(node.attrs?.text ?? "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  return { text, collapsed: node.attrs?.collapsed === true };
}

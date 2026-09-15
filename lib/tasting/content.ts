import type { JSONContent } from "@tiptap/react";
import { extractCountableText, extractPlainText } from "@/lib/editor/text";
import { SAPIENTE_NODE_NAME } from "@/lib/sapiente/constants";
import { MAX_TASTING_WORDS } from "@/lib/tasting/constants";

function splitWords(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  return trimmed.split(/\s+/);
}

export function makeExcerpt(text: string, maxWords: number) {
  const words = splitWords(text);
  if (words.length === 0) return "";
  if (words.length <= maxWords) return words.join(" ");
  return `${words.slice(0, maxWords).join(" ")}…`;
}

export function contentToParagraphs(content: JSONContent): string[] {
  const paragraphs: string[] = [];

  function walk(node: JSONContent) {
    if (node.type === SAPIENTE_NODE_NAME) return;
    if (node.type === "sceneBreak") {
      paragraphs.push("* * *");
      return;
    }
    if (
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "blockquote"
    ) {
      const text = extractPlainText(node).replace(/\s+/g, " ").trim();
      if (text) paragraphs.push(text);
      return;
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) walk(child);
    }
  }

  walk(content);
  return paragraphs;
}

export function truncateJsonContent(
  content: JSONContent,
  maxWords = MAX_TASTING_WORDS,
): { content: JSONContent; wordCount: number; truncated: boolean } {
  const remaining = { count: Math.max(0, maxWords) };
  const truncated = { value: false };
  const next = takeNode(content, remaining, truncated) ?? {
    type: "doc",
    content: [{ type: "paragraph" }],
  };
  const wordCount = Math.max(0, maxWords - remaining.count);

  return {
    content: next,
    wordCount,
    truncated: truncated.value,
  };
}

function takeNode(
  node: JSONContent,
  remaining: { count: number },
  truncated: { value: boolean },
): JSONContent | null {
  if (node.type === SAPIENTE_NODE_NAME) return null;

  if (remaining.count <= 0) {
    truncated.value = true;
    return null;
  }

  if (typeof node.text === "string") {
    const words = splitWords(node.text);
    if (words.length === 0) return { ...node };
    if (words.length <= remaining.count) {
      remaining.count -= words.length;
      return { ...node };
    }

    truncated.value = true;
    const taken = words.slice(0, remaining.count).join(" ");
    remaining.count = 0;
    return { ...node, text: taken };
  }

  if (!Array.isArray(node.content) || node.content.length === 0) {
    return { ...node };
  }

  const children: JSONContent[] = [];
  for (const child of node.content) {
    if (remaining.count <= 0) {
      truncated.value = true;
      break;
    }
    const taken = takeNode(child, remaining, truncated);
    if (taken) children.push(taken);
  }

  return { ...node, content: children };
}

export function tastingExcerptFromContent(content: JSONContent, maxWords: number) {
  return makeExcerpt(extractCountableText(content), maxWords);
}

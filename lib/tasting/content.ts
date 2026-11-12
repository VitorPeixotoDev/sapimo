import type { JSONContent } from "@tiptap/react";
import { extractCountableText } from "@/lib/editor/text";
import {
  SAPIENTE_NODE_NAME,
  STRUCTURE_SKELETON_NODE,
} from "@/lib/sapiente/constants";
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

export type TastingRun = {
  text: string;
  bold: boolean;
  fontSize: string | null;
};

export type TastingBlock = {
  text: string;
  runs: TastingRun[];
};

const TASTING_FONT_SIZE = /^(\d+(?:\.\d+)?)(pt|px|rem|em)$/;

export function contentToParagraphs(content: JSONContent): string[] {
  return contentToBlocks(content).map((block) => block.text);
}

export function contentToBlocks(content: JSONContent): TastingBlock[] {
  const blocks: TastingBlock[] = [];

  function walk(node: JSONContent) {
    if (node.type === SAPIENTE_NODE_NAME || node.type === STRUCTURE_SKELETON_NODE) {
      return;
    }
    if (node.type === "sceneBreak") {
      blocks.push({ text: "* * *", runs: [{ text: "* * *", bold: false, fontSize: null }] });
      return;
    }
    if (node.type === "paragraph" || node.type === "heading" || node.type === "blockquote") {
      const runs = node.type === "blockquote" ? blockquoteRuns(node) : tastingRuns(node);
      const text = runs.map((run) => run.text).join("");
      if (!text.trim()) {
        blocks.push({ text: "", runs: [] });
        return;
      }
      blocks.push({ text, runs });
      return;
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) walk(child);
    }
  }

  walk(content);
  return blocks;
}

export function sliceTastingRuns(runs: TastingRun[], start: number, length: number) {
  const end = start + Math.max(0, length);
  const sliced: TastingRun[] = [];
  let cursor = 0;
  for (const run of runs) {
    const runEnd = cursor + run.text.length;
    const from = Math.max(cursor, start);
    const to = Math.min(runEnd, end);
    if (to > from) {
      sliced.push({ ...run, text: run.text.slice(from - cursor, to - cursor) });
    }
    cursor = runEnd;
    if (cursor >= end) break;
  }
  return sliced;
}

function blockquoteRuns(node: JSONContent): TastingRun[] {
  const runs: TastingRun[] = [];
  for (const child of node.content ?? []) {
    const inner = tastingRuns(child);
    if (inner.length === 0) continue;
    if (runs.length > 0) runs.push({ text: " ", bold: false, fontSize: null });
    runs.push(...inner);
  }
  return runs;
}

function tastingRuns(node: JSONContent): TastingRun[] {
  const runs: TastingRun[] = [];

  function walk(current: JSONContent, bold: boolean, fontSize: string | null) {
    const nextBold = bold || current.marks?.some((mark) => mark.type === "bold") === true;
    const nextSize = fontSizeFrom(current) ?? fontSize;
    if (typeof current.text === "string" && current.text.length > 0) {
      const previous = runs[runs.length - 1];
      if (previous && previous.bold === nextBold && previous.fontSize === nextSize) {
        previous.text += current.text;
      } else {
        runs.push({ text: current.text, bold: nextBold, fontSize: nextSize });
      }
      return;
    }
    if (current.type === "hardBreak") {
      runs.push({ text: "\n", bold: nextBold, fontSize: nextSize });
      return;
    }
    for (const child of current.content ?? []) walk(child, nextBold, nextSize);
  }

  for (const child of node.content ?? []) walk(child, false, null);
  return runs;
}

function fontSizeFrom(node: JSONContent) {
  for (const mark of node.marks ?? []) {
    if (mark.type !== "textStyle") continue;
    const size = mark.attrs?.fontSize;
    if (typeof size === "string" && TASTING_FONT_SIZE.test(size.trim())) return size.trim();
  }
  return null;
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
  if (node.type === SAPIENTE_NODE_NAME || node.type === STRUCTURE_SKELETON_NODE) {
    return null;
  }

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

export function concatJsonContents(
  parts: { title: string; content: JSONContent }[],
): JSONContent {
  const content: JSONContent[] = [];

  for (const part of parts) {
    const title = part.title.trim();
    if (title) {
      content.push({
        type: "heading",
        attrs: { level: 1 },
        content: [{ type: "text", text: title }],
      });
    }
    if (Array.isArray(part.content.content) && part.content.content.length > 0) {
      content.push(...part.content.content);
    }
  }

  return {
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }],
  };
}

import type { JSONContent } from "@tiptap/react";
import type { DocumentContent } from "@/lib/documents/types";
import {
  getActiveDocument,
  isManuscriptContent,
} from "@/lib/manuscript";
import {
  SAPIENTE_NODE_NAME,
  STRUCTURE_SKELETON_NODE,
} from "@/lib/sapiente/constants";

function countWordTokens(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function countWords(content: DocumentContent | string | undefined) {
  return countWordTokens(extractCountableText(content));
}

export type CharacterCount = {
  withSpaces: number;
  withoutSpaces: number;
};

export function countCharactersInString(text: string): CharacterCount {
  return {
    withSpaces: text.length,
    withoutSpaces: text.replace(/\s/gu, "").length,
  };
}

export function countCharacters(
  content: DocumentContent | string | undefined,
): CharacterCount {
  return countCharactersInString(extractText(content, { countable: true, separator: "" }));
}

export function extractCountableText(
  content: DocumentContent | string | undefined,
): string {
  return extractText(content, { countable: true });
}

export function measureCountableContent(content: DocumentContent | string | undefined) {
  const text = extractCountableText(content);
  const characters = countCharacters(content);
  return {
    text,
    words: countWordTokens(text),
    withSpaces: characters.withSpaces,
    withoutSpaces: characters.withoutSpaces,
  };
}

export function extractPlainText(
  content: DocumentContent | string | undefined,
): string {
  return extractText(content, { countable: false });
}

function extractText(
  content: DocumentContent | string | undefined,
  options: { countable: boolean; separator?: string },
): string {
  const separator = options.separator ?? " ";
  if (!content) return "";

  if (isManuscriptContent(content)) {
    return extractText(getActiveDocument(content)?.content, options);
  }

  if (typeof content === "string") {
    try {
      return extractText(JSON.parse(content) as JSONContent, options);
    } catch {
      return content.replace(/<[^>]+>/g, separator);
    }
  }

  if (
    options.countable &&
    (content.type === SAPIENTE_NODE_NAME ||
      content.type === STRUCTURE_SKELETON_NODE)
  ) {
    return "";
  }
  if (content.type === "sceneBreak") return "* * *";
  if (content.type === "pageBreak") return "";

  const pieces: string[] = [];
  if (content.text) pieces.push(content.text);
  if (Array.isArray(content.content)) {
    pieces.push(
      content.content.map((node) => extractText(node, options)).join(separator),
    );
  }

  return pieces.join(separator);
}

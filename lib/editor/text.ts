import type { JSONContent } from "@tiptap/react";
import type { DocumentContent } from "@/lib/documents/types";
import {
  getActiveDocument,
  isManuscriptContent,
} from "@/lib/manuscript";
import { SAPIENTE_NODE_NAME } from "@/lib/sapiente/constants";

function countWordTokens(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function countWords(content: DocumentContent | string | undefined) {
  return countWordTokens(extractCountableText(content));
}

export function extractCountableText(
  content: DocumentContent | string | undefined,
): string {
  return extractText(content, { countable: true });
}

export function extractPlainText(
  content: DocumentContent | string | undefined,
): string {
  return extractText(content, { countable: false });
}

function extractText(
  content: DocumentContent | string | undefined,
  options: { countable: boolean },
): string {
  if (!content) return "";

  if (isManuscriptContent(content)) {
    return extractText(getActiveDocument(content)?.content, options);
  }

  if (typeof content === "string") {
    try {
      return extractText(JSON.parse(content) as JSONContent, options);
    } catch {
      return content.replace(/<[^>]+>/g, " ");
    }
  }

  if (options.countable && content.type === SAPIENTE_NODE_NAME) return "";
  if (content.type === "sceneBreak") return "* * *";
  if (content.type === "pageBreak") return "";

  const pieces: string[] = [];
  if (content.text) pieces.push(content.text);
  if (Array.isArray(content.content)) {
    pieces.push(
      content.content.map((node) => extractText(node, options)).join(" "),
    );
  }

  return pieces.join(" ");
}

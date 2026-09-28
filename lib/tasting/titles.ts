import { PROJECT_TEMPLATES, TEMPLATE_STYLES } from "@/lib/manuscript/templates";
import type { TemplateNode } from "@/lib/manuscript/types";

export const MIN_TASTING_TITLE_LENGTH = 5;

const CREATION_DEFAULT_TITLES = new Set<string>(["texto", "novo capítulo"]);

const UNTITLED_CHAPTER_TITLES = new Set<string>(["sem título", "sem nome"]);

const CREATION_DEFAULT_BOOK_TITLES = new Set<string>(["sem título"]);

for (const template of PROJECT_TEMPLATES) {
  collectDocumentTitles(template.nodes);
  CREATION_DEFAULT_BOOK_TITLES.add(normalizeTitle(template.name));
}

for (const style of TEMPLATE_STYLES) {
  CREATION_DEFAULT_BOOK_TITLES.add(normalizeTitle(style.name));
}

function collectDocumentTitles(nodes: TemplateNode[]) {
  for (const node of nodes) {
    if (node.type === "document") {
      CREATION_DEFAULT_TITLES.add(normalizeTitle(node.title));
      continue;
    }
    collectDocumentTitles(node.children);
  }
}

function normalizeTitle(title: string) {
  return title.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
}

export function isUntitledChapterTitle(title: string) {
  const compact = title.trim().replace(/\s+/g, " ");
  if (!compact) return true;
  return UNTITLED_CHAPTER_TITLES.has(normalizeTitle(compact));
}

export function isCreationDefaultChapterTitle(title: string) {
  const compact = title.trim().replace(/\s+/g, " ");
  if (isUntitledChapterTitle(compact)) return false;
  if (/^\d+\.\s*novo capítulo$/i.test(compact)) return true;
  return CREATION_DEFAULT_TITLES.has(normalizeTitle(compact));
}

export function isCreationDefaultBookTitle(title: string) {
  const compact = title.trim().replace(/\s+/g, " ");
  if (!compact) return true;
  return CREATION_DEFAULT_BOOK_TITLES.has(normalizeTitle(compact));
}

export function tastingTitleIssue(title: string) {
  const compact = title.trim().replace(/\s+/g, " ");
  if (isUntitledChapterTitle(compact)) return null;
  if (compact.length < MIN_TASTING_TITLE_LENGTH) {
    return `Use um nome com pelo menos ${MIN_TASTING_TITLE_LENGTH} caracteres, ou deixe sem nome.`;
  }
  if (isCreationDefaultChapterTitle(compact)) {
    return "Troque o nome que veio na criação, ou apague o nome.";
  }
  return null;
}

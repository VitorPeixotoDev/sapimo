import type { Editor } from "@tiptap/react";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import { canSplit } from "@tiptap/pm/transform";

export const EM_DASH = "—";
export const EM_DASH_PREFIX = "— ";
export const DIALOGUE_PREFIX_RE = /^(—|–)\s?/;

export type SlashQuery = {
  query: string;
  from: number;
  to: number;
};

export function isDialogueText(text: string) {
  return DIALOGUE_PREFIX_RE.test(text);
}

function shouldSplitTextblock(offset: number, size: number) {
  return offset > 0 && offset < size;
}

export function isolateSelectionInTransaction(tr: Transaction): Transaction {
  const { selection } = tr;
  if (!(selection instanceof TextSelection) || selection.empty) {
    return tr;
  }

  const originalFrom = selection.from;
  const originalTo = selection.to;
  const splitAt: number[] = [];

  if (
    selection.$to.parent.isTextblock &&
    shouldSplitTextblock(selection.$to.parentOffset, selection.$to.parent.content.size)
  ) {
    splitAt.push(originalTo);
  }

  if (
    selection.$from.parent.isTextblock &&
    shouldSplitTextblock(selection.$from.parentOffset, selection.$from.parent.content.size)
  ) {
    splitAt.push(originalFrom);
  }

  for (const pos of [...new Set(splitAt)].sort((a, b) => b - a)) {
    const mapped = tr.mapping.map(pos);
    if (mapped <= 0 || mapped >= tr.doc.content.size) continue;
    if (!canSplit(tr.doc, mapped)) continue;
    tr.split(mapped);
  }

  const nextFrom = tr.mapping.map(originalFrom, 1);
  const nextTo = tr.mapping.map(originalTo, -1);
  const $start = tr.doc.resolve(Math.min(nextFrom, nextTo));
  const $end = tr.doc.resolve(Math.max(nextFrom, nextTo));

  if ($start.parent.isTextblock && $end.parent.isTextblock) {
    tr.setSelection(TextSelection.create(tr.doc, $start.start(), $end.end()));
  }

  return tr;
}

export function normalizeSlashText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");
}

export function getSlashQuery(editor: Editor): SlashQuery | null {
  const { selection } = editor.state;
  if (!selection.empty || !editor.isEditable) return null;

  const { $from } = selection;
  if ($from.parent.type.name !== "paragraph") return null;

  const text = $from.parent.textContent;
  if (!text.startsWith("/")) return null;
  if (text.includes("\n")) return null;
  if ($from.parentOffset !== text.length) return null;

  return {
    query: text.slice(1),
    from: $from.start(),
    to: $from.pos,
  };
}

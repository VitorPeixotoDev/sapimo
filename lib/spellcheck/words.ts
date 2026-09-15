import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";

export const WORD_PATTERN = /[\p{L}]+(?:['’][\p{L}]+)*(?:-[\p{L}]+)*/gu;

export type WordRange = {
  word: string;
  from: number;
  to: number;
};

export function collectWordRanges(doc: ProseMirrorNode): WordRange[] {
  const ranges: WordRange[] = [];

  doc.descendants((node, pos) => {
    if (node.type.name === "codeBlock") return false;
    if (!node.isText || !node.text) return;
    if (node.marks.some((mark) => mark.type.name === "code")) return;

    WORD_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null = WORD_PATTERN.exec(node.text);
    while (match) {
      if (match[0].length >= 2) {
        ranges.push({
          word: match[0],
          from: pos + match.index,
          to: pos + match.index + match[0].length,
        });
      }
      match = WORD_PATTERN.exec(node.text);
    }
  });

  return ranges;
}

export function uniqueWords(ranges: WordRange[]) {
  return [...new Set(ranges.map((range) => range.word))];
}

export function wordAtCursor(state: EditorState): WordRange | null {
  const { from, to, empty } = state.selection;
  if (!empty) {
    const word = state.doc.textBetween(from, to, " ").trim();
    return word ? { word, from, to } : null;
  }

  return wordAtPos(state, from);
}

export function wordAtPos(state: EditorState, pos: number): WordRange | null {
  const $pos = state.doc.resolve(pos);
  if (!$pos.parent.isTextblock) return null;

  const parentStart = $pos.start();
  const text = $pos.parent.textContent;
  const offset = $pos.parentOffset;
  const isWord = (char: string | undefined) => Boolean(char && /[\p{L}'’\-]/u.test(char));

  let start = offset;
  let end = offset;
  while (start > 0 && isWord(text[start - 1])) start -= 1;
  while (end < text.length && isWord(text[end])) end += 1;

  if (start === end) return null;
  const word = text.slice(start, end);
  if (word.length < 2) return null;

  return { word, from: parentStart + start, to: parentStart + end };
}

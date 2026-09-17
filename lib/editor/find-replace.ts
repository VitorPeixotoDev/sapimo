import type { Editor } from "@tiptap/react";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

export type FindMatch = {
  from: number;
  to: number;
};

export type FindOptions = {
  caseSensitive?: boolean;
  wholeWord?: boolean;
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isWordChar(char: string | undefined) {
  return Boolean(char && /[\p{L}\p{N}]/u.test(char));
}

export function collectFindMatches(
  doc: ProseMirrorNode,
  query: string,
  options: FindOptions = {},
): FindMatch[] {
  const needle = query.trim();
  if (!needle) return [];

  const matches: FindMatch[] = [];
  const haystackFlags = options.caseSensitive ? "g" : "gi";
  const pattern = new RegExp(escapeRegExp(needle), haystackFlags);

  doc.descendants((node, pos) => {
    if (node.type.name === "codeBlock") return false;
    if (!node.isText || !node.text) return;

    pattern.lastIndex = 0;
    let match = pattern.exec(node.text);
    while (match) {
      const from = pos + match.index;
      const to = from + match[0].length;
      const before = node.text[match.index - 1];
      const after = node.text[match.index + match[0].length];
      const wordOk =
        !options.wholeWord || (!isWordChar(before) && !isWordChar(after));
      if (wordOk) matches.push({ from, to });
      match = pattern.exec(node.text);
    }
  });

  return matches;
}

export function nextFindIndex(matches: FindMatch[], pos: number, direction: 1 | -1) {
  if (matches.length === 0) return -1;
  if (direction === 1) {
    const index = matches.findIndex((match) => match.from >= pos);
    return index === -1 ? 0 : index;
  }
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    if (match && match.to <= pos) return index;
  }
  return matches.length - 1;
}

export function selectFindMatch(editor: Editor, match: FindMatch) {
  editor.chain().focus().setTextSelection({ from: match.from, to: match.to }).run();
  const element = editor.view.domAtPos(match.from).node;
  if (element instanceof Element) {
    element.scrollIntoView({ block: "center", inline: "nearest" });
    return;
  }
  if (element.parentElement) {
    element.parentElement.scrollIntoView({ block: "center", inline: "nearest" });
  }
}

export function replaceFindMatch(editor: Editor, match: FindMatch, replacement: string) {
  editor
    .chain()
    .focus()
    .command(({ tr, dispatch }) => {
      tr.insertText(replacement, match.from, match.to);
      dispatch?.(tr);
      return true;
    })
    .run();
}

export function replaceAllMatches(editor: Editor, query: string, replacement: string, options: FindOptions) {
  const matches = collectFindMatches(editor.state.doc, query, options);
  if (matches.length === 0) return 0;

  editor
    .chain()
    .focus()
    .command(({ tr, dispatch }) => {
      for (let index = matches.length - 1; index >= 0; index -= 1) {
        const match = matches[index];
        if (!match) continue;
        tr.insertText(replacement, match.from, match.to);
      }
      dispatch?.(tr);
      return true;
    })
    .run();

  return matches.length;
}

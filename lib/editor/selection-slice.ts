import type { Editor, JSONContent } from "@tiptap/react";

export function selectedDocument(editor: Editor): JSONContent | null {
  if (editor.isDestroyed) return null;
  const { from, to, empty } = editor.state.selection;
  if (empty || from === to) return null;

  const json = editor.state.doc.slice(from, to).content.toJSON() as
    | JSONContent
    | JSONContent[]
    | null;
  const content = Array.isArray(json) ? json : json ? [json] : [];
  if (content.length === 0) return null;
  return { type: "doc", content };
}

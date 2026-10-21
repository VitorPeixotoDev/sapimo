import { Extension, InputRule } from "@tiptap/core";

function previousChar(text: string) {
  return text.slice(-1);
}

export function typographicQuote(before: string, kind: "double" | "single") {
  const opens = !before || /[\s(\[{«„]/.test(before);
  if (kind === "double") return opens ? "“" : "”";
  return opens ? "‘" : "’";
}

export const AutoCorrect = Extension.create({
  name: "autoCorrect",

  addInputRules() {
    return [
      new InputRule({
        find: /\.\.\.$/,
        handler: ({ state, range }) => {
          state.tr.insertText("…", range.from, range.to);
        },
      }),
      new InputRule({
        find: /"$/,
        handler: ({ state, range }) => {
          const $from = state.doc.resolve(range.from);
          const before = $from.parent.textBetween(0, $from.parentOffset, "");
          state.tr.insertText(typographicQuote(previousChar(before), "double"), range.from, range.to);
        },
      }),
      new InputRule({
        find: /(Sr|Sra|Dr|Dra|p)\. $/,
        handler: ({ state, range, match }) => {
          const title = match[1] ?? "p";
          state.tr.insertText(`${title}.\u00a0`, range.from, range.to);
        },
      }),
    ];
  },
});

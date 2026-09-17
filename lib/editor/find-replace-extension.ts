import { Extension } from "@tiptap/core";
import type { Editor } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { FindMatch } from "@/lib/editor/find-replace";

const findKey = new PluginKey<DecorationSet>("findReplaceDecorations");
const FIND_META = "findReplace";

type FindMeta = {
  matches: FindMatch[];
  current: number;
};

export const FindReplace = Extension.create({
  name: "findReplace",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: findKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            const meta = tr.getMeta(FIND_META) as FindMeta | undefined;
            if (!meta) {
              return tr.docChanged ? old.map(tr.mapping, tr.doc) : old;
            }

            const decorations = meta.matches.map((match, index) =>
              Decoration.inline(match.from, match.to, {
                class:
                  index === meta.current
                    ? "find-match find-match-current"
                    : "find-match",
              }),
            );
            return DecorationSet.create(tr.doc, decorations);
          },
        },
        props: {
          decorations(state) {
            return findKey.getState(state) ?? DecorationSet.empty;
          },
        },
      }),
    ];
  },
});

export function setFindDecorations(editor: Editor, matches: FindMatch[], current: number) {
  editor.view.dispatch(editor.state.tr.setMeta(FIND_META, { matches, current }));
}

import { Node, canInsertNode, mergeAttributes } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";

export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-type="page-break"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "page-break",
        class: "manual-page-break",
        contenteditable: "true",
        "data-text-inert": "",
      }),
    ];
  },

  addCommands() {
    return {
      insertPageBreak:
        () =>
        ({ chain, state }) => {
          if (!canInsertNode(state, this.type)) return false;

          return chain()
            .insertContent({ type: this.name })
            .command(({ dispatch, state: nextState, tr }) => {
              if (!dispatch) return true;
              const { $to } = tr.selection;
              const posAfter = $to.end();
              if (!$to.nodeAfter) {
                const paragraph = nextState.schema.nodes.paragraph?.create();
                if (paragraph) {
                  tr.insert(posAfter, paragraph);
                  tr.setSelection(TextSelection.create(tr.doc, posAfter + 1));
                }
              }
              tr.scrollIntoView();
              return true;
            })
            .run();
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      "Mod-Enter": () => this.editor.commands.insertPageBreak(),
    };
  },
});

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pageBreak: {
      insertPageBreak: () => ReturnType;
    };
  }
}

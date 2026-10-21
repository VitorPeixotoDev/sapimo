import {
  Extension,
  Node,
  canInsertNode,
  mergeAttributes,
  textInputRule,
} from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { typographicQuote } from "@/lib/editor/autocorrect-extension";
import {
  DIALOGUE_PREFIX_RE,
  EM_DASH,
  EM_DASH_PREFIX,
  isolateSelectionInTransaction,
  isDialogueText,
} from "@/lib/editor/literary";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    literary: {
      isolateSelectionBlocks: () => ReturnType;
      toggleChapterTitle: () => ReturnType;
      toggleSceneTitle: () => ReturnType;
      toggleLiteraryQuote: () => ReturnType;
      toggleDialogue: () => ReturnType;
      insertDialogueLine: () => ReturnType;
      insertIsolatedGlyph: (glyph: "dash" | "quote") => ReturnType;
    };
    sceneBreak: {
      insertSceneBreak: () => ReturnType;
    };
  }
}

export const SceneBreak = Node.create({
  name: "sceneBreak",
  group: "block",
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-type="scene-break"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "scene-break",
        class: "scene-break",
        contenteditable: "true",
        "data-text-inert": "",
      }),
      "* * *",
    ];
  },

  addCommands() {
    return {
      insertSceneBreak:
        () =>
        ({ chain, state }) => {
          if (!canInsertNode(state, this.type)) return false;

          return chain()
            .insertContent({ type: this.name })
            .command(({ dispatch, state: nextState, tr }) => {
              if (!dispatch) return true;

              const { $to } = tr.selection;
              const posAfter = $to.end();

              if ($to.nodeAfter) {
                if ($to.nodeAfter.isTextblock) {
                  tr.setSelection(TextSelection.create(tr.doc, $to.pos + 1));
                } else if ($to.nodeAfter.isBlock) {
                  tr.setSelection(NodeSelection.create(tr.doc, $to.pos));
                } else {
                  tr.setSelection(TextSelection.create(tr.doc, $to.pos));
                }
              } else {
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
});

export const Literary = Extension.create({
  name: "literary",

  addInputRules() {
    return [
      textInputRule({
        find: /-- $/,
        replace: EM_DASH_PREFIX,
      }),
    ];
  },

  addCommands() {
    return {
      isolateSelectionBlocks:
        () =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          if (dispatch) dispatch(tr);
          return true;
        },

      toggleChapterTitle:
        () =>
        ({ chain }) => {
          return chain().isolateSelectionBlocks().toggleHeading({ level: 1 }).run();
        },

      toggleSceneTitle:
        () =>
        ({ chain }) => {
          return chain().isolateSelectionBlocks().toggleHeading({ level: 2 }).run();
        },

      toggleLiteraryQuote:
        () =>
        ({ chain }) => {
          return chain().isolateSelectionBlocks().toggleBlockquote().run();
        },

      toggleDialogue:
        () =>
        ({ chain, state }) => {
          if (!state.selection.$from.parent.isTextblock) return false;

          return chain()
            .isolateSelectionBlocks()
            .command(({ commands, state: nextState }) => {
              const { $from } = nextState.selection;
              for (let depth = $from.depth; depth > 0; depth -= 1) {
                if ($from.node(depth).type.name === "blockquote") {
                  return commands.toggleBlockquote();
                }
              }
              return true;
            })
            .command(({ dispatch, tr, state: nextState }) => {
              const { from, to } = tr.selection;
              const paragraph = nextState.schema.nodes.paragraph;
              const italic = nextState.schema.marks.italic;
              const blocks: { pos: number; start: number; size: number; typeName: string }[] = [];

              tr.doc.nodesBetween(from, to, (node, pos) => {
                if (!node.isTextblock) return true;
                blocks.push({
                  pos,
                  start: pos + 1,
                  size: node.content.size,
                  typeName: node.type.name,
                });
                return false;
              });

              if (blocks.length === 0) return false;

              for (let index = blocks.length - 1; index >= 0; index -= 1) {
                const block = blocks[index];
                if (!block) continue;

                if (block.typeName === "heading" && paragraph) {
                  tr.setNodeMarkup(block.pos, paragraph);
                }

                if (italic && block.size > 0) {
                  tr.removeMark(block.start, block.start + block.size, italic);
                }

                const text = tr.doc.textBetween(block.start, block.start + block.size, "");
                const prefix = text.match(DIALOGUE_PREFIX_RE);
                if (prefix) {
                  tr.delete(block.start, block.start + prefix[0].length);
                } else {
                  tr.insertText(EM_DASH_PREFIX, block.start);
                }
              }

              if (dispatch) dispatch(tr);
              return true;
            })
            .run();
        },

      insertIsolatedGlyph:
        (glyph) =>
        ({ dispatch, state, tr }) => {
          const { $from } = state.selection;
          if (!$from.parent.isTextblock) return false;

          const before = $from.parent.textBetween(0, $from.parentOffset, "");
          const text =
            glyph === "dash" ? EM_DASH : typographicQuote(before.slice(-1), "double");
          tr.insertText(text, $from.pos);
          if (dispatch) dispatch(tr);
          return true;
        },

      insertDialogueLine:
        () =>
        ({ chain }) => {
          return chain()
            .command(({ commands, state }) => {
              if (state.selection.$from.parent.type.name === "heading") {
                return commands.setParagraph();
              }
              return true;
            })
            .command(({ dispatch, state: nextState, tr }) => {
              const { $from } = nextState.selection;
              if (!$from.parent.isTextblock) return false;
              if (isDialogueText($from.parent.textContent)) return true;

              tr.insertText(EM_DASH_PREFIX, $from.start());
              if (dispatch) dispatch(tr);
              return true;
            })
            .run();
        },
    };
  },
});

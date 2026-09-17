import { Extension } from "@tiptap/core";
import type { Mark } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";

type CopiedFormat = {
  marks: Mark[];
  block: {
    textAlign: string | null;
    lineHeight: string | null;
    paragraphSpacing: string | null;
    indent: string | null;
    firstLineIndent: string | null;
  };
};

export const FormatPainter = Extension.create<
  Record<string, never>,
  { copied: CopiedFormat | null; armed: boolean }
>({
  name: "formatPainter",

  addStorage() {
    return { copied: null, armed: false };
  },

  addCommands() {
    return {
      copySelectionFormat:
        () =>
        ({ editor }) => {
          const { $from } = editor.state.selection;
          let block = {
            textAlign: null as string | null,
            lineHeight: null as string | null,
            paragraphSpacing: null as string | null,
            indent: null as string | null,
            firstLineIndent: null as string | null,
          };
          for (let depth = $from.depth; depth > 0; depth -= 1) {
            const node = $from.node(depth);
            if (node.type.name === "paragraph" || node.type.name === "heading") {
              block = {
                textAlign: node.attrs.textAlign ?? null,
                lineHeight: node.attrs.lineHeight ?? null,
                paragraphSpacing: node.attrs.paragraphSpacing ?? null,
                indent: node.attrs.indent ?? null,
                firstLineIndent: node.attrs.firstLineIndent ?? null,
              };
              break;
            }
          }

          this.storage.copied = {
            marks: $from.marks().filter((mark) => mark.type.name !== "annotation"),
            block,
          };
          this.storage.armed = true;
          return true;
        },
      applyCopiedFormat:
        () =>
        ({ chain, state }) => {
          const copied = this.storage.copied;
          if (!copied) return false;
          const { from, to } = state.selection;
          if (from === to) return false;

          let next = chain().isolateSelectionBlocks();
          for (const mark of copied.marks) {
            next = next.setMark(mark.type.name, mark.attrs);
          }
          if (copied.block.textAlign) next = next.setTextAlign(copied.block.textAlign);
          else next = next.unsetTextAlign();
          const applied = next
            .setBlockLineHeight(copied.block.lineHeight)
            .setParagraphSpacing(copied.block.paragraphSpacing)
            .setFirstLineIndent(copied.block.firstLineIndent)
            .setBlockIndent(copied.block.indent)
            .run();
          this.storage.armed = false;
          this.storage.copied = null;
          return applied;
        },
      clearCopiedFormat:
        () =>
        () => {
          this.storage.copied = null;
          this.storage.armed = false;
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("formatPainterApply"),
        props: {
          handleDOMEvents: {
            mouseup: (_view, event) => {
              if (!this.storage.armed || !this.storage.copied) return false;
              const target = event.target;
              if (
                target instanceof Element &&
                target.closest(".editor-bubble-menu, [data-preserve-editor-focus]")
              ) {
                return false;
              }
              requestAnimationFrame(() => {
                if (this.editor.isDestroyed) return;
                this.editor.commands.applyCopiedFormat();
              });
              return false;
            },
          },
        },
      }),
    ];
  },
});

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    formatPainter: {
      copySelectionFormat: () => ReturnType;
      applyCopiedFormat: () => ReturnType;
      clearCopiedFormat: () => ReturnType;
    };
  }

  interface Storage {
    formatPainter: {
      copied: CopiedFormat | null;
      armed: boolean;
    };
  }
}

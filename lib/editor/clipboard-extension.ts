import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { sanitizePastedHtml, plainTextToHtml } from "@/lib/editor/clipboard";

const clipboardKey = new PluginKey("writerClipboard");

export const WriterClipboard = Extension.create({
  name: "writerClipboard",

  addCommands() {
    return {
      pastePlainText:
        (text: string) =>
        ({ chain }) =>
          chain().insertContent(plainTextToHtml(text)).run(),
    };
  },

  addKeyboardShortcuts() {
    return {
      "Mod-Shift-v": () => {
        void navigator.clipboard
          .readText()
          .then((text) => {
            if (!text || this.editor.isDestroyed) return;
            this.editor.commands.pastePlainText(text);
          })
          .catch(() => undefined);
        return true;
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: clipboardKey,
        props: {
          transformPastedHTML(html) {
            return sanitizePastedHtml(html);
          },
        },
      }),
    ];
  },
});

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    writerClipboard: {
      pastePlainText: (text: string) => ReturnType;
    };
  }
}

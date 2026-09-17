import { Extension } from "@tiptap/core";

export const WriterKeymap = Extension.create({
  name: "writerKeymap",

  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.commands.indentSelection(),
      "Shift-Tab": () => this.editor.commands.outdentSelection(),
      "Mod-m": () => this.editor.commands.clearSelectionFormatting(),
    };
  },
});

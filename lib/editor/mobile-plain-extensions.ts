import { Mark, Node, mergeAttributes } from "@tiptap/core";
import { ANNOTATION_MARK } from "@/lib/editor/annotation";

function ignoredBlock(name: "pageBreak" | "sceneBreak", dataType: string) {
  return Node.create({
    name,
    group: "block",
    atom: true,
    selectable: false,
    draggable: false,

    parseHTML() {
      return [{ tag: `div[data-type="${dataType}"]` }];
    },

    renderHTML({ HTMLAttributes }) {
      return [
        "div",
        mergeAttributes(HTMLAttributes, {
          "data-type": dataType,
          class: "mobile-ignored-node",
          "aria-hidden": "true",
          contenteditable: "false",
        }),
      ];
    },
  });
}

export const MobileIgnoredPageBreak = ignoredBlock("pageBreak", "page-break");
export const MobileIgnoredSceneBreak = ignoredBlock("sceneBreak", "scene-break");

export const MobileIgnoredAnnotation = Mark.create({
  name: ANNOTATION_MARK,
  excludes: ANNOTATION_MARK,
  inclusive: false,
  keepOnSplit: false,

  addAttributes() {
    return {
      id: { default: null, rendered: false },
      color: { default: "yellow", rendered: false },
      note: { default: "", rendered: false },
      createdAt: { default: null, rendered: false },
      updatedAt: { default: null, rendered: false },
    };
  },

  parseHTML() {
    return [{ tag: "mark[data-annotation-id]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

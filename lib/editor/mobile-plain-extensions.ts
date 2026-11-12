import { Mark, Node, mergeAttributes } from "@tiptap/core";
import type { JSONContent } from "@tiptap/react";
import { ANNOTATION_MARK } from "@/lib/editor/annotation";
import { SAPIENTE_NODE_NAME, STRUCTURE_SKELETON_NODE } from "@/lib/sapiente/constants";

const MOBILE_MARKS = new Set([
  "bold",
  "italic",
  "strike",
  "code",
  "link",
  "underline",
  "textStyle",
  ANNOTATION_MARK,
]);

const MOBILE_NODES = new Set([
  "doc",
  "paragraph",
  "heading",
  "text",
  "hardBreak",
  "blockquote",
  "bulletList",
  "orderedList",
  "listItem",
  "codeBlock",
  "horizontalRule",
  SAPIENTE_NODE_NAME,
  STRUCTURE_SKELETON_NODE,
  "pageBreak",
  "sceneBreak",
]);

export function prepareMobileContent(content: JSONContent): JSONContent {
  const walked = walkMobileNode(content);
  if (Array.isArray(walked) || walked.type !== "doc") {
    return { type: "doc", content: asBlocks(walked) };
  }
  return walked;
}

function walkMobileNode(node: JSONContent): JSONContent | JSONContent[] {
  const type = node.type ?? "paragraph";
  if (!MOBILE_NODES.has(type)) {
    return (node.content ?? []).flatMap((child) => asBlocks(walkMobileNode(child)));
  }

  const next: JSONContent = { ...node, type };
  if (Array.isArray(node.marks)) {
    const marks = node.marks.filter((mark) => mark.type && MOBILE_MARKS.has(mark.type));
    if (marks.length > 0) next.marks = marks;
    else delete next.marks;
  }
  if (Array.isArray(node.content)) {
    next.content = node.content.flatMap((child) => asBlocks(walkMobileNode(child)));
  }
  return next;
}

function asBlocks(node: JSONContent | JSONContent[]) {
  return Array.isArray(node) ? node : [node];
}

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

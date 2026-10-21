import { Node, mergeAttributes } from "@tiptap/core";
import {
  SAPIENTE_HTML_TYPE,
  SAPIENTE_NODE_NAME,
} from "@/lib/sapiente/constants";

export const SapienteBriefing = Node.create({
  name: SAPIENTE_NODE_NAME,
  group: "block",
  content: "block+",
  atom: true,
  defining: true,
  isolating: true,
  selectable: false,
  draggable: false,

  addAttributes() {
    return {
      collapsed: {
        default: false,
        parseHTML: (element) =>
          element.getAttribute("data-collapsed") === "true",
        renderHTML: (attributes) => ({
          "data-collapsed": attributes.collapsed ? "true" : "false",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: `aside[data-type="${SAPIENTE_HTML_TYPE}"]` }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "aside",
      mergeAttributes(HTMLAttributes, {
        "data-type": SAPIENTE_HTML_TYPE,
        class: "sapiente-briefing",
      }),
      0,
    ];
  },

  addNodeView() {
    return () => {
      const dom = document.createElement("aside");
      dom.className = "sapiente-briefing";
      dom.setAttribute("data-type", SAPIENTE_HTML_TYPE);
      dom.setAttribute("aria-hidden", "true");
      // Um nó oculto com contenteditable=false faz o Firefox trocar o cursor
      // do capítulo inteiro para a seta e ignorar a seleção.
      dom.setAttribute("contenteditable", "true");
      dom.setAttribute("data-text-inert", "");
      return {
        dom,
        ignoreMutation: () => true,
      };
    };
  },
});

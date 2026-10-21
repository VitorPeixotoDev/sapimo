import { Node, mergeAttributes } from "@tiptap/core";
import type { Editor } from "@tiptap/core";
import {
  STRUCTURE_SKELETON_HTML_TYPE,
  STRUCTURE_SKELETON_NODE,
} from "@/lib/sapiente/constants";

export const STRUCTURE_SKELETON_DELETE_EVENT = "structure-skeleton-delete";

export function updateStructureSkeleton(
  editor: Editor,
  change: { collapsed: boolean } | "delete",
) {
  return editor.commands.command(({ tr, state }) => {
    let position: number | null = null;
    state.doc.descendants((node, pos) => {
      if (node.type.name !== STRUCTURE_SKELETON_NODE) return true;
      position = pos;
      return false;
    });
    if (position == null) return false;
    const current = state.doc.nodeAt(position);
    if (!current) return false;
    if (change === "delete") {
      tr.delete(position, position + current.nodeSize);
      return true;
    }
    tr.setNodeMarkup(position, undefined, {
      ...current.attrs,
      collapsed: change.collapsed,
    });
    return true;
  });
}

export const StructureSkeleton = Node.create({
  name: STRUCTURE_SKELETON_NODE,
  group: "block",
  atom: true,
  defining: true,
  selectable: false,
  draggable: false,

  addAttributes() {
    return {
      text: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-suggestion") ?? "",
        renderHTML: (attributes) => ({
          "data-suggestion": attributes.text ?? "",
        }),
      },
      collapsed: {
        default: false,
        parseHTML: (element) => element.getAttribute("data-collapsed") === "true",
        renderHTML: (attributes) => ({
          "data-collapsed": attributes.collapsed ? "true" : "false",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: `aside[data-type="${STRUCTURE_SKELETON_HTML_TYPE}"]` }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "aside",
      mergeAttributes(HTMLAttributes, {
        "data-type": STRUCTURE_SKELETON_HTML_TYPE,
        class: "structure-skeleton",
      }),
    ];
  },

  addNodeView() {
    return ({ editor, node }) => {
      const dom = document.createElement("aside");
      dom.className = "structure-skeleton";
      dom.setAttribute("data-type", STRUCTURE_SKELETON_HTML_TYPE);
      // Firefox trata contenteditable=false como uma parede: o cursor vira
      // seta e a seleção morre até o mouse descer ou a página rolar.
      dom.setAttribute("contenteditable", "true");
      dom.setAttribute("data-text-inert", "");
      dom.style.pointerEvents = "none";

      const actions = document.createElement("div");
      actions.className = "structure-skeleton-actions";
      actions.style.pointerEvents = "auto";

      const close = actionButton("Fechar sugestão", closeIcon());
      close.addEventListener("click", () => {
        updateStructureSkeleton(editor, { collapsed: true });
      });

      const remove = actionButton("Excluir sugestão", trashIcon());
      remove.addEventListener("click", () => {
        editor.view.dom.dispatchEvent(
          new CustomEvent(STRUCTURE_SKELETON_DELETE_EVENT, { bubbles: true }),
        );
      });

      actions.append(close, remove);

      const kicker = document.createElement("p");
      kicker.className = "structure-skeleton-kicker";
      kicker.textContent = "Sugestão";

      const body = document.createElement("p");
      body.className = "structure-skeleton-body";

      dom.append(actions, kicker, body);

      const paint = (current: typeof node) => {
        const collapsed = current.attrs.collapsed === true;
        dom.hidden = collapsed;
        dom.classList.toggle("structure-skeleton-collapsed", collapsed);
        body.textContent = String(current.attrs.text ?? "");
      };
      paint(node);

      return {
        dom,
        ignoreMutation: () => true,
        stopEvent: (event) => {
          const target = event.target;
          return (
            target instanceof Element &&
            Boolean(target.closest(".structure-skeleton-action"))
          );
        },
        update: (current) => {
          if (current.type.name !== STRUCTURE_SKELETON_NODE) return false;
          paint(current);
          return true;
        },
      };
    };
  },
});

function actionButton(label: string, icon: SVGElement) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "structure-skeleton-action";
  button.setAttribute("aria-label", label);
  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("pointerdown", (event) => event.preventDefault());
  button.append(icon);
  return button;
}

function iconSvg(path: string) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  return svg;
}

function closeIcon() {
  return iconSvg("M18 6 6 18M6 6l12 12");
}

function trashIcon() {
  return iconSvg(
    "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6",
  );
}

import { Extension, getStyleProperty } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { isolateSelectionInTransaction } from "@/lib/editor/literary";
import { ANNOTATION_MARK } from "@/lib/editor/annotation";
import { WRITING_FONTS, writingFontFamilyValue } from "@/lib/editor-preferences";

export const BLOCK_STYLE_TYPES = ["paragraph", "heading"] as const;

export const SELECTION_FONT_SIZES = [
  { id: "default", label: "Padrão", value: null },
  { id: "10", label: "10 pt", value: "10pt" },
  { id: "11", label: "11 pt", value: "11pt" },
  { id: "12", label: "12 pt", value: "12pt" },
  { id: "14", label: "14 pt", value: "14pt" },
  { id: "16", label: "16 pt", value: "16pt" },
  { id: "18", label: "18 pt", value: "18pt" },
  { id: "24", label: "24 pt", value: "24pt" },
  { id: "36", label: "36 pt", value: "36pt" },
] as const;

export const SELECTION_LINE_HEIGHTS = [
  { id: "default", label: "Padrão", value: null },
  { id: "tight", label: "Simples", value: "1" },
  { id: "snug", label: "1,15", value: "1.15" },
  { id: "normal", label: "1,5", value: "1.5" },
  { id: "relaxed", label: "1,75", value: "1.75" },
  { id: "loose", label: "Duplo", value: "2" },
] as const;

export const FIRST_LINE_INDENT = "2em";

export const LINE_HEIGHT_RANGE = {
  min: 1,
  max: 3,
  step: 0.05,
  fallback: 1.6,
} as const;

export const SELECTION_LETTER_SPACINGS = [
  { id: "default", label: "Padrão", value: null },
  { id: "tighter", label: "Mais junto", value: "-0.04em" },
  { id: "tight", label: "Junto", value: "-0.02em" },
  { id: "normal", label: "Normal", value: "0" },
  { id: "wide", label: "Aberto", value: "0.04em" },
  { id: "wider", label: "Mais aberto", value: "0.08em" },
  { id: "widest", label: "Espaçado", value: "0.16em" },
] as const;

export const SELECTION_PARAGRAPH_SPACINGS = [
  { id: "default", label: "Padrão", value: null },
  { id: "none", label: "Nenhum", value: "0" },
  { id: "sm", label: "Pequeno", value: "0.5em" },
  { id: "md", label: "Médio", value: "1em" },
  { id: "lg", label: "Grande", value: "1.75em" },
  { id: "xl", label: "Enorme", value: "2.5em" },
] as const;

export const SELECTION_TEXT_COLORS = [
  { id: "default", label: "Padrão", value: null },
  { id: "ink", label: "Tinta", value: "#1c1917" },
  { id: "slate", label: "Ardósia", value: "#475569" },
  { id: "rose", label: "Vinho", value: "#9f1239" },
  { id: "amber", label: "Âmbar", value: "#92400e" },
  { id: "emerald", label: "Musgo", value: "#065f46" },
  { id: "indigo", label: "Anil", value: "#3730a3" },
  { id: "paper", label: "Papel", value: "#f8f4ea" },
] as const;

export const SELECTION_HIGHLIGHTS = [
  { id: "default", label: "Nenhum", value: null },
  { id: "sun", label: "Sol", value: "#fde68a" },
  { id: "leaf", label: "Folha", value: "#bbf7d0" },
  { id: "sky", label: "Céu", value: "#bfdbfe" },
  { id: "petal", label: "Pétala", value: "#fbcfe8" },
  { id: "sand", label: "Areia", value: "#f5d0a9" },
] as const;

const INDENT_STEP = 1.5;
const INDENT_MAX = 6;

function isBlockStyleType(name: string) {
  return name === "paragraph" || name === "heading";
}

function parseEm(value: unknown) {
  if (typeof value !== "string" || value.trim() === "") return 0;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function applyBlockAttribute(tr: Transaction, key: string, value: string | null) {
  const { from, to } = tr.selection;
  const positions: number[] = [];

  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (isBlockStyleType(node.type.name)) positions.push(pos);
    return true;
  });

  for (const pos of [...new Set(positions)].sort((a, b) => b - a)) {
    const node = tr.doc.nodeAt(pos);
    if (!node) continue;
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      [key]: value,
    });
  }

  return tr;
}

function adjustBlockIndent(tr: Transaction, delta: number) {
  const { from, to } = tr.selection;
  const positions: number[] = [];

  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (isBlockStyleType(node.type.name)) positions.push(pos);
    return true;
  });

  for (const pos of [...new Set(positions)].sort((a, b) => b - a)) {
    const node = tr.doc.nodeAt(pos);
    if (!node) continue;
    const next = Math.min(INDENT_MAX, Math.max(0, parseEm(node.attrs.indent) + delta));
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      indent: next === 0 ? null : `${next}em`,
    });
  }

  return tr;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    letterSpacing: {
      setLetterSpacing: (letterSpacing: string) => ReturnType;
      unsetLetterSpacing: () => ReturnType;
    };
    blockStyle: {
      setBlockLineHeight: (
        lineHeight: string | null,
        options?: { addToHistory?: boolean; isolate?: boolean },
      ) => ReturnType;
      setParagraphSpacing: (paragraphSpacing: string | null) => ReturnType;
      setFirstLineIndent: (firstLineIndent: string | null) => ReturnType;
      setBlockIndent: (indent: string | null) => ReturnType;
      toggleFirstLineIndent: () => ReturnType;
      indentSelection: () => ReturnType;
      outdentSelection: () => ReturnType;
      clearSelectionFormatting: () => ReturnType;
    };
  }
}

declare module "@tiptap/extension-text-style" {
  interface TextStyleAttributes {
    letterSpacing?: string | null;
  }
}

export const LetterSpacing = Extension.create({
  name: "letterSpacing",

  addOptions() {
    return {
      types: ["textStyle"],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          letterSpacing: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              getStyleProperty(element, "letter-spacing") ?? element.style.letterSpacing,
            renderHTML: (attributes: { letterSpacing?: string | null }) => {
              if (!attributes.letterSpacing) return {};
              return { style: `letter-spacing: ${attributes.letterSpacing}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setLetterSpacing:
        (letterSpacing) =>
        ({ chain }) =>
          chain().setMark("textStyle", { letterSpacing }).run(),
      unsetLetterSpacing:
        () =>
        ({ chain }) =>
          chain().setMark("textStyle", { letterSpacing: null }).removeEmptyTextStyle().run(),
    };
  },
});

export const BlockStyle = Extension.create({
  name: "blockStyle",

  addGlobalAttributes() {
    return [
      {
        types: [...BLOCK_STYLE_TYPES],
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              getStyleProperty(element, "line-height") ?? (element.style.lineHeight || null),
            renderHTML: (attributes: { lineHeight?: string | null }) => {
              if (!attributes.lineHeight) return {};
              return { style: `line-height: ${attributes.lineHeight}` };
            },
          },
          paragraphSpacing: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              getStyleProperty(element, "margin-bottom") ?? (element.style.marginBottom || null),
            renderHTML: (attributes: { paragraphSpacing?: string | null }) => {
              if (!attributes.paragraphSpacing) return {};
              return { style: `margin-bottom: ${attributes.paragraphSpacing}` };
            },
          },
          indent: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              getStyleProperty(element, "padding-left") ?? (element.style.paddingLeft || null),
            renderHTML: (attributes: { indent?: string | null }) => {
              if (!attributes.indent) return {};
              return { style: `padding-left: ${attributes.indent}` };
            },
          },
          firstLineIndent: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              getStyleProperty(element, "text-indent") ?? (element.style.textIndent || null),
            renderHTML: (attributes: { firstLineIndent?: string | null }) => {
              if (!attributes.firstLineIndent) return {};
              return { style: `text-indent: ${attributes.firstLineIndent}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setBlockLineHeight:
        (lineHeight, options) =>
        ({ tr, dispatch }) => {
          if (options?.isolate !== false) isolateSelectionInTransaction(tr);
          applyBlockAttribute(tr, "lineHeight", lineHeight);
          if (options?.addToHistory === false) {
            tr.setMeta("addToHistory", false);
          }
          if (dispatch) dispatch(tr);
          return true;
        },
      setParagraphSpacing:
        (paragraphSpacing) =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          applyBlockAttribute(tr, "paragraphSpacing", paragraphSpacing);
          if (dispatch) dispatch(tr);
          return true;
        },
      setFirstLineIndent:
        (firstLineIndent) =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          applyBlockAttribute(tr, "firstLineIndent", firstLineIndent);
          if (dispatch) dispatch(tr);
          return true;
        },
      setBlockIndent:
        (indent) =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          applyBlockAttribute(tr, "indent", indent);
          if (dispatch) dispatch(tr);
          return true;
        },
      toggleFirstLineIndent:
        () =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          const { $from } = tr.selection;
          let current: string | null = null;
          for (let depth = $from.depth; depth > 0; depth -= 1) {
            const node = $from.node(depth);
            if (node.type.name === "paragraph" || node.type.name === "heading") {
              current = node.attrs.firstLineIndent ?? null;
              break;
            }
          }
          applyBlockAttribute(tr, "firstLineIndent", current ? null : FIRST_LINE_INDENT);
          if (dispatch) dispatch(tr);
          return true;
        },
      indentSelection:
        () =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          adjustBlockIndent(tr, INDENT_STEP);
          if (dispatch) dispatch(tr);
          return true;
        },
      outdentSelection:
        () =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          adjustBlockIndent(tr, -INDENT_STEP);
          if (dispatch) dispatch(tr);
          return true;
        },
      clearSelectionFormatting:
        () =>
        ({ tr, dispatch }) => {
          isolateSelectionInTransaction(tr);
          applyBlockAttribute(tr, "lineHeight", null);
          applyBlockAttribute(tr, "paragraphSpacing", null);
          applyBlockAttribute(tr, "indent", null);
          applyBlockAttribute(tr, "firstLineIndent", null);
          applyBlockAttribute(tr, "textAlign", null);
          const { from, to } = tr.selection;
          if (from !== to) {
            const annotationType = tr.doc.type.schema.marks[ANNOTATION_MARK];
            if (!annotationType) {
              tr.removeMark(from, to);
            } else {
              const removals: { from: number; to: number; type: typeof annotationType }[] = [];
              tr.doc.nodesBetween(from, to, (node, pos) => {
                if (!node.isText) return;
                for (const mark of node.marks) {
                  if (mark.type !== annotationType) {
                    removals.push({
                      from: pos,
                      to: pos + node.nodeSize,
                      type: mark.type,
                    });
                  }
                }
              });
              for (const removal of removals) {
                tr.removeMark(removal.from, removal.to, removal.type);
              }
            }
          }
          if (dispatch) dispatch(tr);
          return true;
        },
    };
  },
});

export function parseLineHeight(value: string | null | undefined) {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(LINE_HEIGHT_RANGE.max, Math.max(LINE_HEIGHT_RANGE.min, parsed));
}

export function formatLineHeight(value: number) {
  const clamped = Math.min(LINE_HEIGHT_RANGE.max, Math.max(LINE_HEIGHT_RANGE.min, value));
  const stepped = Math.round(clamped / LINE_HEIGHT_RANGE.step) * LINE_HEIGHT_RANGE.step;
  return String(Number(stepped.toFixed(2)));
}

export function fontIdFromFamily(fontFamily: string | null | undefined) {
  if (!fontFamily) return null;
  return WRITING_FONTS.find((font) => writingFontFamilyValue(font.id) === fontFamily)?.id ?? null;
}

export function sameStyleValue(current: unknown, expected: string | null) {
  if (expected === null) return !current;
  return String(current ?? "") === expected;
}

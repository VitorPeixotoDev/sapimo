import type { Editor, JSONContent } from "@tiptap/react";
import type { Node as PMNode, Slice } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { AddMarkStep, RemoveMarkStep, ReplaceAroundStep, ReplaceStep } from "@tiptap/pm/transform";

export const ANNOTATION_MARK = "annotation";
export const ANNOTATION_SIDEBAR_WIDTH = 320;
export const ANNOTATION_NOTE_MAX_LENGTH = 4000;

export const ANNOTATION_COLORS = [
  {
    id: "yellow",
    label: "Amarelo",
    background: "#ffe08a",
    swatch: "#f5c84c",
  },
  {
    id: "orange",
    label: "Laranja",
    background: "#ffc48a",
    swatch: "#f0a24c",
  },
  {
    id: "blue",
    label: "Azul",
    background: "#a8d4ff",
    swatch: "#6ba8e8",
  },
  {
    id: "pink",
    label: "Rosa",
    background: "#f7b0c8",
    swatch: "#e87a9e",
  },
] as const;

export type AnnotationColorId = (typeof ANNOTATION_COLORS)[number]["id"];

export type AnnotationAttrs = {
  id: string;
  color: AnnotationColorId;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type AnnotationRecord = AnnotationAttrs & {
  from: number;
  to: number;
  quote: string;
};

export type AnnotationRange = {
  from: number;
  to: number;
  attrs: AnnotationAttrs;
};

const COLOR_IDS = new Set<string>(ANNOTATION_COLORS.map((color) => color.id));

export function isAnnotationColorId(value: unknown): value is AnnotationColorId {
  return typeof value === "string" && COLOR_IDS.has(value);
}

export function annotationColor(id: unknown) {
  const colorId = isAnnotationColorId(id) ? id : "yellow";
  return ANNOTATION_COLORS.find((color) => color.id === colorId) ?? ANNOTATION_COLORS[0];
}

export function normalizeAnnotationNote(value: unknown) {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").slice(0, ANNOTATION_NOTE_MAX_LENGTH);
}

export function isAnnotationId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

export function stripInvalidAnnotationMarksFromJSON(content: JSONContent): JSONContent {
  const walk = (node: JSONContent): JSONContent => {
    const next: JSONContent = { ...node };
    if (Array.isArray(node.marks)) {
      next.marks = node.marks.filter((mark) => {
        if (mark.type !== ANNOTATION_MARK) return true;
        return isAnnotationId(mark.attrs?.id);
      });
      if (next.marks.length === 0) delete next.marks;
    }
    if (Array.isArray(node.content)) {
      next.content = node.content.map(walk);
    }
    return next;
  };

  return walk(content);
}

export function createAnnotationAttrs(
  patch: Partial<AnnotationAttrs> & Pick<AnnotationAttrs, "id">,
): AnnotationAttrs {
  const now = new Date().toISOString();
  return {
    id: patch.id,
    color: isAnnotationColorId(patch.color) ? patch.color : "yellow",
    note: normalizeAnnotationNote(patch.note),
    createdAt: typeof patch.createdAt === "string" && patch.createdAt ? patch.createdAt : now,
    updatedAt: typeof patch.updatedAt === "string" && patch.updatedAt ? patch.updatedAt : now,
  };
}

function markAttrs(mark: { attrs: Record<string, unknown> }): AnnotationAttrs | null {
  const id = mark.attrs.id;
  if (!isAnnotationId(id)) return null;
  return createAnnotationAttrs({
    id,
    color: isAnnotationColorId(mark.attrs.color) ? mark.attrs.color : "yellow",
    note: normalizeAnnotationNote(mark.attrs.note),
    createdAt: typeof mark.attrs.createdAt === "string" ? mark.attrs.createdAt : "",
    updatedAt: typeof mark.attrs.updatedAt === "string" ? mark.attrs.updatedAt : "",
  });
}

export function collectAnnotationRanges(doc: PMNode, id?: string): AnnotationRange[] {
  const ranges: AnnotationRange[] = [];

  doc.descendants((node, pos) => {
    if (!node.isText) return;

    const mark = node.marks.find((candidate) => candidate.type.name === ANNOTATION_MARK);
    if (!mark) return;

    const attrs = markAttrs(mark);
    if (!attrs) return;
    if (id && attrs.id !== id) return;

    const from = pos;
    const to = pos + node.nodeSize;
    const last = ranges[ranges.length - 1];
    if (last && last.to === from && last.attrs.id === attrs.id) {
      last.to = to;
      return;
    }

    ranges.push({ from, to, attrs });
  });

  return ranges;
}

export function collectAnnotations(doc: PMNode): AnnotationRecord[] {
  const grouped = new Map<string, AnnotationRecord>();

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;

    const mark = node.marks.find((candidate) => candidate.type.name === ANNOTATION_MARK);
    if (!mark) return;

    const attrs = markAttrs(mark);
    if (!attrs) return;

    const from = pos;
    const to = pos + node.nodeSize;
    const existing = grouped.get(attrs.id);
    if (!existing) {
      grouped.set(attrs.id, {
        ...attrs,
        from,
        to,
        quote: node.text,
      });
      return;
    }

    const adjacent = from === existing.to;
    existing.to = to;
    existing.quote = `${existing.quote}${adjacent ? "" : " "}${node.text}`;
    if (attrs.updatedAt > existing.updatedAt) {
      existing.note = attrs.note;
      existing.color = attrs.color;
      existing.updatedAt = attrs.updatedAt;
    }
  });

  return [...grouped.values()].sort((a, b) => a.from - b.from);
}

export function findContiguousAnnotationRange(doc: PMNode, pos: number, id: string) {
  return (
    collectAnnotationRanges(doc, id).find((range) => range.from <= pos && pos <= range.to) ?? null
  );
}

export function transactionTouchesAnnotations(tr: Transaction) {
  return tr.steps.some((step) => {
    const json = step.toJSON() as { mark?: { type?: string } };
    return json.mark?.type === ANNOTATION_MARK;
  });
}

function restoreAnnotationRange(editor: Editor) {
  editor.commands.restorePinnedSelection();
  const { from, to } = editor.state.selection;
  if (from === to) return null;
  return { from, to };
}

export function getRangeAnnotation(
  editor: Editor,
  from: number,
  to: number,
): AnnotationAttrs | null {
  const found = new Map<string, AnnotationAttrs>();

  editor.state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText || !node.text) return;

    const mark = node.marks.find((candidate) => candidate.type.name === ANNOTATION_MARK);
    const next = mark ? markAttrs(mark) : null;
    if (!next) return;
    found.set(next.id, next);
  });

  if (found.size !== 1) return null;
  return found.values().next().value ?? null;
}

export function getSelectionAnnotation(editor: Editor): AnnotationAttrs | null {
  const { from, to, empty } = editor.state.selection;
  if (empty) return null;

  const found: AnnotationAttrs[] = [];
  const ids = new Set<string>();
  let uncovered = false;

  editor.state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText || !node.text) return;

    const mark = node.marks.find((candidate) => candidate.type.name === ANNOTATION_MARK);
    const next = mark ? markAttrs(mark) : null;
    if (!next) {
      uncovered = true;
      return;
    }
    found.push(next);
    ids.add(next.id);
  });

  if (uncovered || found.length === 0 || ids.size !== 1) return null;
  return found[0] ?? null;
}

function isExactAnnotationSelection(editor: Editor, id: string) {
  const { from, to } = editor.state.selection;
  return collectAnnotationRanges(editor.state.doc, id).some(
    (range) => range.from === from && range.to === to,
  );
}

export function applyAnnotationColor(editor: Editor, color: AnnotationColorId) {
  const range = restoreAnnotationRange(editor);
  if (!range) return false;

  const current = getRangeAnnotation(editor, range.from, range.to);
  if (current && isExactAnnotationSelection(editor, current.id)) {
    return editor.commands.updateAnnotation(current.id, { color });
  }

  return editor.commands.setAnnotation(
    createAnnotationAttrs({
      id: current?.id ?? crypto.randomUUID(),
      color,
      note: current?.note,
      createdAt: current?.createdAt,
    }),
  );
}

export function ensureSelectionAnnotation(
  editor: Editor,
  color: AnnotationColorId = "yellow",
) {
  const range = restoreAnnotationRange(editor);
  if (!range) return null;

  const current = getRangeAnnotation(editor, range.from, range.to);
  if (current && getSelectionAnnotation(editor)) return current;

  const attrs = createAnnotationAttrs({
    id: current?.id ?? crypto.randomUUID(),
    color: current?.color ?? color,
    note: current?.note,
    createdAt: current?.createdAt,
  });
  editor.commands.setAnnotation(attrs);
  return getRangeAnnotation(editor, range.from, range.to) ?? attrs;
}

function nodeHasAnnotation(node: PMNode) {
  return node.marks.some((mark) => mark.type.name === ANNOTATION_MARK);
}

function rangeHasAnnotation(doc: PMNode, from: number, to: number) {
  const max = doc.content.size;
  const start = Math.max(0, Math.min(from, to, max));
  const end = Math.max(start, Math.min(Math.max(from, to), max));
  if (start === end) return doc.resolve(start).marks().some((mark) => mark.type.name === ANNOTATION_MARK);
  let found = false;
  doc.nodesBetween(start, end, (node) => {
    if (found) return false;
    if (nodeHasAnnotation(node)) found = true;
  });
  return found;
}

function sliceHasAnnotation(slice: Slice) {
  let found = false;
  slice.content.descendants((node) => {
    if (found) return false;
    if (nodeHasAnnotation(node)) found = true;
  });
  return found;
}

export function transactionEditsAnnotations(transaction: Transaction) {
  if (!transaction.docChanged) return false;
  for (const step of transaction.steps) {
    if (step instanceof AddMarkStep || step instanceof RemoveMarkStep) {
      if (step.mark.type.name === ANNOTATION_MARK) return true;
      continue;
    }
    if (!(step instanceof ReplaceStep || step instanceof ReplaceAroundStep)) continue;
    if (rangeHasAnnotation(transaction.before, step.from, step.to) || sliceHasAnnotation(step.slice)) {
      return true;
    }
  }
  return false;
}

export function saveSelectionAnnotationNote(editor: Editor, note: string) {
  const current = ensureSelectionAnnotation(editor);
  if (!current) return false;
  return editor.commands.updateAnnotation(current.id, {
    note: normalizeAnnotationNote(note),
  });
}

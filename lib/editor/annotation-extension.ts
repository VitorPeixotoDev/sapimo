import { Mark, mergeAttributes } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import {
  ANNOTATION_MARK,
  annotationColor,
  collectAnnotationRanges,
  createAnnotationAttrs,
  findContiguousAnnotationRange,
  isAnnotationColorId,
  isAnnotationId,
  normalizeAnnotationNote,
  type AnnotationAttrs,
  type AnnotationColorId,
} from "@/lib/editor/annotation";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    annotation: {
      setAnnotation: (attrs: AnnotationAttrs) => ReturnType;
      unsetAnnotation: () => ReturnType;
      updateAnnotation: (
        id: string,
        patch: Partial<Pick<AnnotationAttrs, "color" | "note">>,
      ) => ReturnType;
      removeAnnotation: (id: string) => ReturnType;
      focusAnnotation: (id: string) => ReturnType;
    };
  }
}

let annotationGesture: { x: number; y: number; moved: boolean } | null = null;

function tooltipFor(note: string) {
  const trimmed = note.trim();
  if (!trimmed) return {};
  return {
    title: trimmed.length > 140 ? `${trimmed.slice(0, 137)}…` : trimmed,
  };
}

export const Annotation = Mark.create({
  name: ANNOTATION_MARK,
  excludes: ANNOTATION_MARK,
  inclusive: false,
  exitable: true,
  keepOnSplit: false,
  clearable: false,

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-annotation-id"),
        renderHTML: (attributes: { id?: string | null }) => {
          if (!attributes.id) return {};
          return { "data-annotation-id": attributes.id };
        },
      },
      color: {
        default: "yellow",
        parseHTML: (element: HTMLElement) => {
          const value = element.getAttribute("data-annotation-color");
          return isAnnotationColorId(value) ? value : "yellow";
        },
        renderHTML: (attributes: { color?: string | null }) => ({
          "data-annotation-color": isAnnotationColorId(attributes.color)
            ? attributes.color
            : "yellow",
        }),
      },
      note: {
        default: "",
        parseHTML: (element: HTMLElement) =>
          normalizeAnnotationNote(
            element.getAttribute("data-annotation-note") ?? element.getAttribute("title") ?? "",
          ),
        renderHTML: (attributes: { note?: string | null }) => {
          const note = normalizeAnnotationNote(attributes.note);
          return {
            "data-annotation-note": note,
            ...(note ? { "data-has-note": "true", ...tooltipFor(note) } : {}),
          };
        },
      },
      createdAt: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-annotation-created") ?? "",
        renderHTML: (attributes: { createdAt?: string | null }) =>
          attributes.createdAt ? { "data-annotation-created": attributes.createdAt } : {},
      },
      updatedAt: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-annotation-updated") ?? "",
        renderHTML: (attributes: { updatedAt?: string | null }) =>
          attributes.updatedAt ? { "data-annotation-updated": attributes.updatedAt } : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: `mark[data-annotation-id]` }];
  },

  renderHTML({ HTMLAttributes }) {
    const color = annotationColor(HTMLAttributes["data-annotation-color"]);
    return [
      "mark",
      mergeAttributes(HTMLAttributes, {
        class: "annotation-mark",
        style: `background-color: ${color.background}`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setAnnotation:
        (attrs) =>
        ({ tr, state }) => {
          const type = state.schema.marks[ANNOTATION_MARK];
          if (!type) return false;

          const { from, to } = tr.selection;
          if (from === to) return false;

          tr.removeMark(from, to, type);
          tr.addMark(from, to, type.create(createAnnotationAttrs(attrs)));
          return true;
        },

      unsetAnnotation:
        () =>
        ({ tr, state }) => {
          const type = state.schema.marks[ANNOTATION_MARK];
          if (!type) return false;

          const { from, to } = tr.selection;
          if (from === to) return false;

          tr.removeMark(from, to, type);
          return true;
        },

      updateAnnotation:
        (id, patch) =>
        ({ tr, state }) => {
          const type = state.schema.marks[ANNOTATION_MARK];
          if (!type) return false;

          const ranges = collectAnnotationRanges(tr.doc, id);
          if (ranges.length === 0) return false;

          const nextColor: AnnotationColorId | undefined = isAnnotationColorId(patch.color)
            ? patch.color
            : undefined;
          const nextNote =
            patch.note === undefined ? undefined : normalizeAnnotationNote(patch.note);
          const updatedAt = new Date().toISOString();

          for (const range of ranges) {
            tr.addMark(
              range.from,
              range.to,
              type.create(
                createAnnotationAttrs({
                  ...range.attrs,
                  ...(nextColor ? { color: nextColor } : {}),
                  ...(nextNote !== undefined ? { note: nextNote } : {}),
                  updatedAt,
                }),
              ),
            );
          }

          return true;
        },

      removeAnnotation:
        (id) =>
        ({ tr, state }) => {
          const type = state.schema.marks[ANNOTATION_MARK];
          if (!type) return false;

          const ranges = collectAnnotationRanges(tr.doc, id);
          if (ranges.length === 0) return false;

          for (const range of ranges) {
            tr.removeMark(range.from, range.to, type);
          }

          return true;
        },

      focusAnnotation:
        (id) =>
        ({ tr, dispatch, state }) => {
          const range = collectAnnotationRanges(state.doc, id)[0];
          if (!range) return false;

          tr.setSelection(TextSelection.create(state.doc, range.from, range.to));
          tr.scrollIntoView();
          if (dispatch) dispatch(tr);
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("annotationCleanup"),
        appendTransaction(transactions, _oldState, newState) {
          if (!transactions.some((transaction) => transaction.docChanged)) return null;

          const type = newState.schema.marks[ANNOTATION_MARK];
          if (!type) return null;

          let tr: typeof newState.tr | null = null;
          newState.doc.descendants((node, pos) => {
            if (!node.isText) return;
            const mark = node.marks.find((candidate) => candidate.type === type);
            if (!mark || isAnnotationId(mark.attrs.id)) return;
            tr ??= newState.tr;
            tr.removeMark(pos, pos + node.nodeSize, type);
          });

          return tr;
        },
      }),
      new Plugin({
        key: new PluginKey("annotationSelection"),
        props: {
          handleDOMEvents: {
            mousedown(_view, event) {
              annotationGesture = {
                x: event.clientX,
                y: event.clientY,
                moved: false,
              };
              return false;
            },
            mousemove(_view, event) {
              if (!annotationGesture || annotationGesture.moved) return false;
              if (
                Math.abs(event.clientX - annotationGesture.x) > 4 ||
                Math.abs(event.clientY - annotationGesture.y) > 4
              ) {
                annotationGesture.moved = true;
              }
              return false;
            },
          },
          handleClick: (view, pos, event) => {
            if (annotationGesture?.moved) return false;

            const target = event.target;
            if (!(target instanceof Element) || !target.closest("mark.annotation-mark")) {
              return false;
            }

            const $pos = view.state.doc.resolve(pos);
            const mark = $pos
              .marks()
              .find((candidate) => candidate.type.name === ANNOTATION_MARK);
            const id = mark?.attrs.id;
            if (!isAnnotationId(id)) return false;

            const range = findContiguousAnnotationRange(view.state.doc, pos, id);
            if (!range) return false;

            view.dispatch(
              view.state.tr.setSelection(
                TextSelection.create(view.state.doc, range.from, range.to),
              ),
            );
            return true;
          },
        },
      }),
    ];
  },
});

import type { AnnotationColorId, AnnotationRecord } from "@/lib/editor/annotation";

export type AnnotationActions = {
  updateNote: (id: string, note: string) => void;
  updateColor: (id: string, color: AnnotationColorId) => void;
  remove: (id: string) => void;
  focus: (id: string) => void;
};

type AnnotationSnapshot = {
  items: AnnotationRecord[];
  actions: AnnotationActions | null;
};

const EMPTY_ITEMS: AnnotationRecord[] = [];
const EMPTY_SNAPSHOT: AnnotationSnapshot = { items: EMPTY_ITEMS, actions: null };

function sameItems(current: AnnotationRecord[], next: AnnotationRecord[]) {
  if (current === next) return true;
  if (current.length !== next.length) return false;
  for (let index = 0; index < current.length; index += 1) {
    const left = current[index];
    const right = next[index];
    if (
      left.id !== right.id ||
      left.updatedAt !== right.updatedAt ||
      left.from !== right.from ||
      left.to !== right.to ||
      left.note !== right.note ||
      left.color !== right.color ||
      left.quote !== right.quote
    ) {
      return false;
    }
  }
  return true;
}

export type AnnotationStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => AnnotationSnapshot;
  getServerSnapshot: () => AnnotationSnapshot;
  publish: (items: AnnotationRecord[]) => void;
  setActions: (actions: AnnotationActions | null) => void;
};

export function createAnnotationStore(): AnnotationStore {
  let actions: AnnotationActions | null = null;
  let snapshot = EMPTY_SNAPSHOT;
  const listeners = new Set<() => void>();

  const emit = (next: AnnotationSnapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY_SNAPSHOT,
    publish(items) {
      if (sameItems(snapshot.items, items) && snapshot.actions === actions) return;
      emit({ items, actions });
    },
    setActions(next) {
      if (snapshot.actions === next && actions === next) return;
      actions = next;
      emit({ items: snapshot.items, actions: next });
    },
  };
}

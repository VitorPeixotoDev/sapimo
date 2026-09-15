"use client";

import { ensureLanes } from "@/lib/plot/lanes";
import type { ManuscriptStructure } from "@/lib/manuscript/types";
import {
  getDefaultPlotSnapshot,
  plotHasUserData,
  sanitizePlotSnapshot,
  serializePlotSnapshot,
} from "@/lib/plot/parse";
import type { PlotSnapshot } from "@/lib/plot/types";
import { updatePlotSnapshot } from "@/src/actions/documents";

export type { PlotSnapshot };
export { getDefaultPlotSnapshot };

const STORAGE_PREFIX = "sapimo:plot:";
const PLOT_AUTOSAVE_MS = 1500;

const cache = new Map<string, PlotSnapshot>();
const cacheMeta = new Map<string, string>();
const seeds = new Map<string, PlotSnapshot | null>();
const listeners = new Map<string, Set<() => void>>();
const pending = new Map<string, PlotSnapshot>();
const persistTimers = new Map<string, ReturnType<typeof setTimeout>>();
const migrated = new Set<string>();
const hydrated = new Set<string>();

function structureKey(structure?: ManuscriptStructure) {
  if (!structure) return "";
  return `${structure.templateId}:${structure.nodes
    .map((node) =>
      node.type === "folder"
        ? `${node.id}:${node.children.map((child) => child.id).join(".")}`
        : node.id,
    )
    .join(",")}`;
}

function readLocalPlotSnapshot(documentId: string): PlotSnapshot | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + documentId);
    if (!raw) return null;
    return sanitizePlotSnapshot(JSON.parse(raw));
  } catch {
    return null;
  }
}

function persistLocalPlotSnapshot(documentId: string, snapshot: PlotSnapshot) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      STORAGE_PREFIX + documentId,
      JSON.stringify(serializePlotSnapshot(snapshot)),
    );
  } catch {
    // quota or private mode
  }
}

function notify(documentId: string) {
  listeners.get(documentId)?.forEach((callback) => callback());
}

async function persistPlotToServer(documentId: string, snapshot: PlotSnapshot) {
  try {
    const result = await updatePlotSnapshot(
      documentId,
      serializePlotSnapshot(snapshot),
    );
    if (!result.ok) persistLocalPlotSnapshot(documentId, snapshot);
  } catch {
    persistLocalPlotSnapshot(documentId, snapshot);
  }
}

function schedulePersist(documentId: string, snapshot: PlotSnapshot) {
  const stored = serializePlotSnapshot(snapshot);
  pending.set(documentId, stored);
  persistLocalPlotSnapshot(documentId, stored);

  const existing = persistTimers.get(documentId);
  if (existing) clearTimeout(existing);

  persistTimers.set(
    documentId,
    setTimeout(() => {
      persistTimers.delete(documentId);
      const next = pending.get(documentId);
      if (!next) return;
      pending.delete(documentId);
      void persistPlotToServer(documentId, next);
    }, PLOT_AUTOSAVE_MS),
  );
}

export function flushPlotSnapshot(documentId: string) {
  const timer = persistTimers.get(documentId);
  if (timer) {
    clearTimeout(timer);
    persistTimers.delete(documentId);
  }

  const next = pending.get(documentId);
  if (!next) return;
  pending.delete(documentId);
  void persistPlotToServer(documentId, next);
}

function remember(
  documentId: string,
  snapshot: PlotSnapshot,
  key: string,
) {
  cache.set(documentId, snapshot);
  cacheMeta.set(documentId, key);
  return snapshot;
}

export function seedPlotSnapshot(
  documentId: string,
  plot: PlotSnapshot | null,
) {
  if (typeof window === "undefined") return;
  if (cache.has(documentId)) return;
  seeds.set(documentId, plot);
}

export function subscribePlot(documentId: string, onStoreChange: () => void) {
  let set = listeners.get(documentId);
  if (!set) {
    set = new Set();
    listeners.set(documentId, set);
  }
  set.add(onStoreChange);

  function onStorage(event: StorageEvent) {
    if (event.key !== STORAGE_PREFIX + documentId) return;
    cache.delete(documentId);
    cacheMeta.delete(documentId);
    onStoreChange();
  }

  function onLeave() {
    flushPlotSnapshot(documentId);
  }

  function onVisibility() {
    if (document.visibilityState === "hidden") onLeave();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener("pagehide", onLeave);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    set.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pagehide", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

export function getPlotSnapshot(
  documentId: string,
  templateId?: string,
  structure?: ManuscriptStructure,
  initialPlot?: PlotSnapshot | null,
): PlotSnapshot {
  const key = structureKey(structure);
  const cached = cache.get(documentId);
  if (cached && cacheMeta.get(documentId) === key) return cached;

  const seeded = sanitizePlotSnapshot(
    initialPlot !== undefined
      ? initialPlot
      : (seeds.get(documentId) ?? null),
  );
  const local = readLocalPlotSnapshot(documentId);
  hydrated.add(documentId);

  const base = cached ?? seeded ?? local ?? null;

  if (!base) {
    const fallback = getDefaultPlotSnapshot(templateId, structure);
    return remember(
      documentId,
      {
        nodes: fallback.nodes.map((node) => ({ ...node })),
        edges: [...fallback.edges],
      },
      key,
    );
  }

  return remember(documentId, ensureLanes(base, templateId, structure), key);
}

export function getServerPlotSnapshot(
  templateId?: string,
  structure?: ManuscriptStructure,
  initialPlot?: PlotSnapshot | null,
): PlotSnapshot {
  const seeded = sanitizePlotSnapshot(initialPlot);
  if (seeded) return ensureLanes(seeded, templateId, structure);
  return getDefaultPlotSnapshot(templateId, structure);
}

export function migratePlotFromLocal(
  documentId: string,
  initialPlot: PlotSnapshot | null,
  templateId?: string,
  structure?: ManuscriptStructure,
) {
  if (migrated.has(documentId)) return;
  migrated.add(documentId);

  const seeded = sanitizePlotSnapshot(initialPlot);
  if (seeded && plotHasUserData(seeded)) {
    persistLocalPlotSnapshot(
      documentId,
      getPlotSnapshot(documentId, templateId, structure, seeded),
    );
    return;
  }

  const local = readLocalPlotSnapshot(documentId);
  if (!local || !plotHasUserData(local)) return;

  const next = ensureLanes(local, templateId, structure);
  cache.set(documentId, next);
  cacheMeta.set(documentId, structureKey(structure));
  notify(documentId);
  schedulePersist(documentId, next);
}

export function setPlotSnapshot(documentId: string, snapshot: PlotSnapshot) {
  cache.set(documentId, snapshot);
  schedulePersist(documentId, snapshot);
  notify(documentId);
}

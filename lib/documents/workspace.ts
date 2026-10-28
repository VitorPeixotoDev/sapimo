import {
  DEFAULT_PAGE_SETUP,
  sanitizePageSetup,
  type PageSetup,
} from "@/lib/editor/page-setup";

export type ReadingPlace = {
  chapterId: string;
  from: number;
  to: number;
  scrollTop: number;
  at: number;
};

export type DocumentWorkspace = {
  sapienteRuns: Record<string, string>;
  sapienteCollapsed: Record<string, boolean>;
  annotationsOpen: boolean;
  pageSetup: PageSetup;
  readingPlace: ReadingPlace | null;
};

export const DEFAULT_DOCUMENT_WORKSPACE: DocumentWorkspace = {
  sapienteRuns: {},
  sapienteCollapsed: {},
  annotationsOpen: false,
  pageSetup: { ...DEFAULT_PAGE_SETUP },
  readingPlace: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asStringRecord(value: unknown) {
  if (!isRecord(value)) return {};
  const next: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!key || typeof entry !== "string") continue;
    next[key.replaceAll("\u0000", "")] = entry.replaceAll("\u0000", "");
  }
  return next;
}

function asBooleanRecord(value: unknown) {
  if (!isRecord(value)) return {};
  const next: Record<string, boolean> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!key || typeof entry !== "boolean") continue;
    next[key] = entry;
  }
  return next;
}

function asFinite(value: unknown, max: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(max, Math.max(0, Math.round(value)));
}

export function sanitizeReadingPlace(value: unknown): ReadingPlace | null {
  if (!isRecord(value)) return null;
  const chapterId =
    typeof value.chapterId === "string" ? value.chapterId.replaceAll("\u0000", "").trim() : "";
  const from = asFinite(value.from, 5_000_000);
  const to = asFinite(value.to, 5_000_000);
  const scrollTop = asFinite(value.scrollTop, 5_000_000);
  const at = asFinite(value.at, Number.MAX_SAFE_INTEGER);
  if (!chapterId || from == null || to == null || scrollTop == null || at == null) return null;
  if (to < from) return null;
  return { chapterId, from, to, scrollTop, at };
}

export function sanitizeDocumentWorkspace(
  value: unknown,
): DocumentWorkspace {
  if (!isRecord(value)) return { ...DEFAULT_DOCUMENT_WORKSPACE, pageSetup: { ...DEFAULT_PAGE_SETUP } };

  return {
    sapienteRuns: asStringRecord(value.sapienteRuns),
    sapienteCollapsed: asBooleanRecord(value.sapienteCollapsed),
    annotationsOpen: value.annotationsOpen === true,
    pageSetup: sanitizePageSetup(value.pageSetup),
    readingPlace: sanitizeReadingPlace(value.readingPlace),
  };
}

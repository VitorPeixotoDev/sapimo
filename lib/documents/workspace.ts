export type DocumentWorkspace = {
  sapienteRuns: Record<string, string>;
  sapienteCollapsed: Record<string, boolean>;
  annotationsOpen: boolean;
};

export const DEFAULT_DOCUMENT_WORKSPACE: DocumentWorkspace = {
  sapienteRuns: {},
  sapienteCollapsed: {},
  annotationsOpen: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asStringRecord(value: unknown) {
  if (!isRecord(value)) return {};
  const next: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!key || typeof entry !== "string") continue;
    next[key] = entry;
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

export function sanitizeDocumentWorkspace(
  value: unknown,
): DocumentWorkspace {
  if (!isRecord(value)) return { ...DEFAULT_DOCUMENT_WORKSPACE };

  return {
    sapienteRuns: asStringRecord(value.sapienteRuns),
    sapienteCollapsed: asBooleanRecord(value.sapienteCollapsed),
    annotationsOpen: value.annotationsOpen === true,
  };
}

"use client";

import {
  getDocumentWorkspace,
  patchDocumentWorkspace,
} from "@/lib/documents/workspace-store";

export function getSapienteRunFingerprint(
  documentId: string,
  chapterId: string,
) {
  return getDocumentWorkspace(documentId).sapienteRuns[chapterId] ?? null;
}

export function markSapienteRun(
  documentId: string,
  chapterId: string,
  fingerprint: string,
) {
  patchDocumentWorkspace(documentId, {
    sapienteRuns: { [chapterId]: fingerprint },
  });
}

export function getSapienteCollapsed(documentId: string, chapterId: string) {
  return getDocumentWorkspace(documentId).sapienteCollapsed[chapterId] === true;
}

export function setSapienteCollapsed(
  documentId: string,
  chapterId: string,
  collapsed: boolean,
) {
  if (getSapienteCollapsed(documentId, chapterId) === collapsed) return;
  patchDocumentWorkspace(documentId, {
    sapienteCollapsed: { [chapterId]: collapsed },
  });
}

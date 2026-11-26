"use client";

import { createContext, useContext, useMemo, useState } from "react";

export const WORKSPACE_MODES = [
  "write",
  "offensive",
  "publisher",
  "settings",
] as const;

export type WorkspaceMode = (typeof WORKSPACE_MODES)[number];

type WorkspaceContextValue = {
  mode: WorkspaceMode;
  setMode: (mode: WorkspaceMode) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  children,
  initialMode = "write",
}: {
  children: React.ReactNode;
  initialMode?: WorkspaceMode;
}) {
  const [mode, setMode] = useState<WorkspaceMode>(initialMode);
  const value = useMemo(() => ({ mode, setMode }), [mode]);

  return (
    <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace deve ser usado dentro de WorkspaceProvider.");
  }
  return context;
}

export function isWritingMode(mode: WorkspaceMode) {
  return mode === "write" || mode === "offensive";
}

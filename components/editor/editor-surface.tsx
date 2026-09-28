"use client";

import { useEffect, useState, type ReactNode } from "react";
import { EditorShell } from "@/components/editor/editor-shell";
import { MobileWritingEditor } from "@/components/editor/mobile-writing-editor";
import { WritingWorkspace } from "@/components/editor/writing-workspace";
import { isHandheldOperatingSystem } from "@/lib/device/handheld-os";
import type { OwnedDocument } from "@/lib/documents/types";
import { fromStoredManuscript } from "@/lib/manuscript";

function useResolvedHandheld(serverHandheld: boolean) {
  const [clientHandheld, setClientHandheld] = useState(false);

  useEffect(() => {
    if (serverHandheld || !isHandheldOperatingSystem()) return;
    setClientHandheld(true);
  }, [serverHandheld]);

  return serverHandheld || clientHandheld;
}

export function EditorSurface({
  document,
  userMenu,
  handheld,
}: {
  document: OwnedDocument;
  userMenu?: ReactNode;
  handheld: boolean;
}) {
  const resolvedHandheld = useResolvedHandheld(handheld);

  if (resolvedHandheld) {
    return (
      <MobileWritingEditor
        documentId={document.id}
        initialTitle={document.title}
        initialStatus={document.status}
      />
    );
  }

  return (
      <EditorShell
        docId={document.id}
        initialTitle={document.title}
        initialStatus={document.status}
        initialContent={fromStoredManuscript(document.structure, document.chapters)}
      initialWorkspace={document.workspace}
      userMenu={userMenu}
    >
      <WritingWorkspace document={document} />
    </EditorShell>
  );
}

export function HandheldSurface({
  mobile,
  children,
  handheld,
}: {
  mobile: ReactNode;
  children: ReactNode;
  handheld: boolean;
}) {
  const resolvedHandheld = useResolvedHandheld(handheld);
  if (resolvedHandheld) return mobile;
  return children;
}

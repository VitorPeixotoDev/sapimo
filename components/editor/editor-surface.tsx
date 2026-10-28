"use client";

import { useEffect, useState, type ReactNode } from "react";
import { EditorShell } from "@/components/editor/editor-shell";
import { MobileWritingEditor } from "@/components/editor/mobile-writing-editor";
import { WritingWorkspace } from "@/components/editor/writing-workspace";
import { isHandheldOperatingSystem } from "@/lib/device/handheld-os";
import type { OwnedDocument } from "@/lib/documents/types";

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
  dailyWords,
  userMenu,
  handheld,
  openBriefing = false,
}: {
  document: OwnedDocument;
  dailyWords: { date: string; words: number }[];
  userMenu?: ReactNode;
  handheld: boolean;
  openBriefing?: boolean;
}) {
  const resolvedHandheld = useResolvedHandheld(handheld);

  if (resolvedHandheld) {
    return (
      <MobileWritingEditor
        documentId={document.id}
        initialTitle={document.title}
        initialStatus={document.status}
        initialWorkspace={document.workspace}
      />
    );
  }

  return (
      <EditorShell
        docId={document.id}
        initialStatus={document.status}
        initialWorkspace={document.workspace}
        dailyWords={dailyWords}
        userMenu={userMenu}
      >
      <WritingWorkspace document={document} openBriefing={openBriefing} />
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

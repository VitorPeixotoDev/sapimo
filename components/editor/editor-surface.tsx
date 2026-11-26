"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Devolutivas } from "@/components/editor/devolutivas";
import { EditorShell } from "@/components/editor/editor-shell";
import { MobileWritingEditor } from "@/components/editor/mobile-writing-editor";
import { useManuscript } from "@/components/editor/manuscript-provider";
import { useWorkspace } from "@/components/editor/workspace-provider";
import { WritingWorkspace } from "@/components/editor/writing-workspace";
import { isHandheldOperatingSystem } from "@/lib/device/handheld-os";
import type { OwnedDocument } from "@/lib/documents/types";
import { chapterForBetaQuote } from "@/lib/editor/quote-anchor";
import type { BetaPassageAnchor } from "@/components/editor/beta-passage-anchor";
import type { DevolutivaComment, ManuscriptDevolutivas } from "@/lib/tasting/devolutivas";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";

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
  devolutivas,
}: {
  document: OwnedDocument;
  dailyWords: { date: string; words: number }[];
  userMenu?: ReactNode;
  handheld: boolean;
  openBriefing?: boolean;
  devolutivas: ManuscriptDevolutivas;
}) {
  const resolvedHandheld = useResolvedHandheld(handheld);
  const { mode, setMode } = useWorkspace();
  const { nodes, activeNodeId, selectNode } = useManuscript();
  const [passage, setPassage] = useState<BetaPassageAnchor | null>(null);

  function openBetaPassage(comment: DevolutivaComment) {
    if (!comment.quote) return;
    const chapterId = chapterForBetaQuote(nodes, comment.chapterId, comment.quote);
    if (chapterId && chapterId !== activeNodeId) selectNode(chapterId);
    setPassage(chapterId ? { chapterId, quote: comment.quote } : null);
    setMode("write");
  }

  if (resolvedHandheld && mode === "offensive") {
    return (
      <div className="bg-background flex h-dvh flex-col">
        <header className="border-border flex h-12 shrink-0 items-center gap-2 border-b px-3">
          <Link
            href={ORIGINAIS_HREF}
            aria-label="Voltar aos originais"
            className="inline-flex size-9 items-center justify-center rounded-2xl text-ink/70"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">Devolutivas</p>
          <Link href={`/editor/${document.id}`} className="text-sm font-medium text-ink">
            Escrever
          </Link>
        </header>
        <div data-editor-scroll className="min-h-0 flex-1 overflow-y-auto">
          <Devolutivas data={devolutivas} onOpenInEditor={openBetaPassage} />
        </div>
      </div>
    );
  }

  if (resolvedHandheld) {
    return (
      <MobileWritingEditor
        documentId={document.id}
        initialTitle={document.title}
        initialStatus={document.status}
        initialWorkspace={document.workspace}
        passageAnchor={passage}
        onPassageAnchored={() => setPassage(null)}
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
      <WritingWorkspace
        document={document}
        openBriefing={openBriefing}
        devolutivas={devolutivas}
      />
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

"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import { TastingContextDialog } from "@/components/editor/tasting-context-dialog";
import type { TastingPublishInput } from "@/lib/tasting/audience";
import { cn } from "@/lib/utils";
import { listManuscriptChapters } from "@/src/actions/documents";
import { publishTastingSelection } from "@/src/actions/tasting";

type ChapterOption = { id: string; title: string };

export function BetaManuscriptDialog({
  manuscriptId,
  title,
  onClose,
}: {
  manuscriptId: string;
  title: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const [chapters, setChapters] = useState<ChapterOption[] | null>(null);
  const [loadError, setLoadError] = useState<string>();
  const [scope, setScope] = useState<"all" | "chapters">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [contextOpen, setContextOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void listManuscriptChapters(manuscriptId).then((result) => {
      if (cancelled) return;
      if (!result) {
        setLoadError("Original não encontrado.");
        setChapters([]);
        return;
      }
      setChapters(result.chapters);
    });
    return () => {
      cancelled = true;
    };
  }, [manuscriptId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !contextOpen) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contextOpen, onClose]);

  const ready = chapters ?? [];
  const chosen =
    scope === "all" ? ready.map((chapter) => chapter.id) : [...selected];
  const canContinue = ready.length > 0 && chosen.length > 0;

  function toggleChapter(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !contextOpen) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="max-h-[min(40rem,calc(100vh-2rem))] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/50 bg-white/90 p-6 shadow-xl shadow-black/10 backdrop-blur-lg"
        >
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Leitores beta
          </p>
          <h2 id={titleId} className="mt-2 text-xl font-medium tracking-tight text-ink">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            O texto vai inteiro para os leitores beta, sem o limite de 5.000 palavras.
          </p>

          {chapters === null ? (
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-ink/60">
              <Loader2 className="size-4 animate-spin" />
              Lendo os capítulos…
            </p>
          ) : ready.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-amber-800">
              {loadError ?? "Este original ainda não tem capítulos."}
            </p>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-2 gap-1.5">
                <ScopeButton pressed={scope === "all"} onClick={() => setScope("all")}>
                  Texto todo
                </ScopeButton>
                <ScopeButton
                  pressed={scope === "chapters"}
                  onClick={() => setScope("chapters")}
                >
                  Capítulos
                </ScopeButton>
              </div>
              {scope === "chapters" ? (
                <ul className="mt-3 flex max-h-56 flex-col gap-1 overflow-y-auto">
                  {ready.map((chapter) => (
                    <li key={chapter.id}>
                      <label className="flex items-center gap-3 rounded-2xl px-2 py-2 text-sm text-ink hover:bg-white/70">
                        <input
                          type="checkbox"
                          checked={selected.has(chapter.id)}
                          onChange={() => toggleChapter(chapter.id)}
                          className="size-4 accent-ink"
                        />
                        <span className="min-w-0 flex-1 truncate">{chapter.title}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink/60">
                  {ready.length === 1
                    ? "Entra o único capítulo deste original."
                    : `Entram os ${ready.length} capítulos, na ordem do original.`}
                </p>
              )}
            </>
          )}

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
            >
              Voltar
            </button>
            <button
              type="button"
              disabled={!canContinue}
              onClick={() => setContextOpen(true)}
              className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
            >
              Continuar
            </button>
          </div>
        </div>
      </div>
      {contextOpen ? (
        <TastingContextDialog
          releaseLock="beta"
          onClose={() => setContextOpen(false)}
          onConfirm={async (input: TastingPublishInput) => {
            const result = await publishTastingSelection(manuscriptId, chosen, input);
            if (result.ok) onClose();
            return result;
          }}
        />
      ) : null}
    </>,
    document.body,
  );
}

function ScopeButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 items-center justify-center rounded-2xl px-3 text-sm font-medium transition",
        pressed
          ? "bg-ink text-paper"
          : "border border-white/50 bg-white/60 text-ink/70 hover:bg-white/80",
      )}
    >
      {children}
    </button>
  );
}

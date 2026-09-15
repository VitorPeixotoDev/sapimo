"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { getTastingChapter } from "@/src/actions/tasting";
import type { TastingChapter, TastingListItem } from "@/lib/tasting/types";
import { MAX_TASTING_WORDS } from "@/lib/tasting/constants";

export function TastingShelf({ items }: { items: TastingListItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <>
      <section className="mb-10">
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Disponíveis para degustação
        </p>
        <h2 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
          Trechos para ler agora
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
          Capítulos inteiros liberados pelos autores, até{" "}
          {MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras. Abertos para
          qualquer pessoa da SAPIMO.
        </p>

        {items.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-ink/20 bg-white/80 px-5 py-6 shadow-sm shadow-black/5 ring-1 ring-ink/10 backdrop-blur-md">
            <p className="text-sm font-medium text-ink">
              Ainda não há degustações
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">
              Quando um autor marcar um capítulo no editor, o trecho aparece
              aqui.
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item.chapterId}>
                <button
                  type="button"
                  onClick={() => setOpenId(item.chapterId)}
                  className="flex h-full w-full flex-col rounded-3xl border border-ink/25 bg-white/80 p-5 text-left shadow-sm shadow-black/5 ring-1 ring-ink/15 backdrop-blur-md transition hover:bg-white"
                >
                  <span className="text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                    Degustação
                  </span>
                  <span className="mt-1.5 text-lg font-medium tracking-tight text-ink">
                    {item.bookTitle}
                  </span>
                  <span className="mt-1 truncate text-sm text-ink/70">
                    {item.chapterTitle}
                    {item.authorName ? ` · ${item.authorName}` : ""}
                  </span>
                  <span className="mt-3 line-clamp-4 text-sm leading-relaxed text-ink/70">
                    {item.excerpt}
                  </span>
                  <span className="mt-5 flex items-center justify-between gap-3">
                    <span className="block h-1 w-10 rounded-full bg-ink" />
                    <span className="text-[11px] tracking-wide text-ink/45 uppercase">
                      {item.wordCount.toLocaleString("pt-BR")}{" "}
                      {item.wordCount === 1 ? "palavra" : "palavras"}
                      {item.truncated ? " · trecho" : ""}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {openId ? (
        <TastingReader
          chapterId={openId}
          preview={items.find((item) => item.chapterId === openId)}
          onClose={() => setOpenId(null)}
        />
      ) : null}
    </>
  );
}

function TastingReader({
  chapterId,
  preview,
  onClose,
}: {
  chapterId: string;
  preview?: TastingListItem;
  onClose: () => void;
}) {
  const titleId = useId();
  const [chapter, setChapter] = useState<TastingChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      setError(undefined);
      const result = await getTastingChapter(chapterId);
      if (cancelled) return;
      if (!result.chapter) {
        setError("Este trecho não está mais disponível.");
        setLoading(false);
        return;
      }
      setChapter(result.chapter);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const title = chapter?.bookTitle ?? preview?.bookTitle ?? "Degustação";
  const subtitle = chapter
    ? `${chapter.chapterTitle} · ${chapter.authorName}`
    : preview
      ? `${preview.chapterTitle}${preview.authorName ? ` · ${preview.authorName}` : ""}`
      : "";

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[min(90dvh,52rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/50 bg-[#f7f4ec] shadow-2xl shadow-black/20"
      >
        <div className="flex items-start gap-3 border-b border-ink/10 px-6 py-5 sm:px-8">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Disponível para degustação
            </p>
            <h2
              id={titleId}
              className="mt-1.5 text-2xl font-medium tracking-tight text-ink"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-sm text-ink/65">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar degustação"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-ink"
          >
            <X className="size-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-ink/50">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : error ? (
            <p className="text-sm text-ink/70">{error}</p>
          ) : chapter ? (
            <article className="space-y-4 text-[17px] leading-8 text-ink/90">
              {chapter.paragraphs.map((paragraph, index) =>
                paragraph === "* * *" ? (
                  <p
                    key={`${index}-break`}
                    className="py-2 text-center tracking-[0.4em] text-ink/40"
                  >
                    * * *
                  </p>
                ) : (
                  <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>
                ),
              )}
            </article>
          ) : null}
        </div>

        {chapter ? (
          <p className="border-t border-ink/10 px-6 py-3 text-center text-[11px] tracking-wide text-ink/45 uppercase sm:px-8">
            {chapter.wordCount.toLocaleString("pt-BR")}{" "}
            {chapter.wordCount === 1 ? "palavra" : "palavras"}
            {chapter.truncated
              ? ` · primeiras ${MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras`
              : ""}
          </p>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

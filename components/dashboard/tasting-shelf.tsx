"use client";

import { useCallback, useState } from "react";
import { AuthorLink } from "@/components/dashboard/author-link";
import { LibrarySaveButton } from "@/components/dashboard/library-save-button";
import { TastingBookActions } from "@/components/dashboard/tasting-book-actions";
import { TastingSynopsisButton } from "@/components/dashboard/tasting-synopsis-button";
import { TastingReader } from "@/components/dashboard/tasting-reader";
import { tastingFormLabel } from "@/lib/tasting/categorize";
import { MAX_TASTING_WORDS } from "@/lib/tasting/constants";
import { bookThumbSrc } from "@/lib/tasting/covers";
import {
  markTastingOpenedInSession,
  useTastingIsNew,
} from "@/lib/tasting/opened-session";
import type { TastingListItem } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

export function TastingShelf({
  items,
  id,
  kicker = "Disponíveis para degustação",
  title = "Trechos para ler agora",
  subtitle,
  caption,
  emptyTitle = "Ainda não há degustações",
  emptyBody = "Quando um autor marcar um capítulo no editor, o trecho aparece aqui.",
  compact = false,
  layout = "shelf",
}: {
  items: TastingListItem[];
  id?: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
  caption?: string;
  emptyTitle?: string;
  emptyBody?: string;
  compact?: boolean;
  layout?: "shelf" | "grid";
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [synopsisId, setSynopsisId] = useState<string | null>(null);
  const closeSynopsis = useCallback(() => setSynopsisId(null), []);
  const openChapter = useCallback((chapterId: string) => {
    markTastingOpenedInSession(chapterId);
    setOpenId(chapterId);
  }, []);
  const description =
    subtitle ??
    `Capítulos inteiros liberados pelos autores, até ${MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras. Abertos para qualquer pessoa da SAPIMO.`;

  return (
    <>
      <section id={id} className={compact ? "scroll-mt-6" : "mb-10 scroll-mt-6"}>
        {compact ? (
          kicker || caption ? (
            <div className="mb-4">
              {kicker ? (
                <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
                  {kicker}
                </p>
              ) : null}
              {caption ? (
                <p
                  className={cn(
                    "max-w-lg text-sm leading-relaxed text-ink/65",
                    kicker && "mt-2",
                  )}
                >
                  {caption}
                </p>
              ) : null}
            </div>
          ) : null
        ) : (
          <>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              {kicker}
            </p>
            <h2 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
              {title}
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
              {description}
            </p>
          </>
        )}

        {items.length === 0 ? (
          <div
            className={
              compact
                ? "rounded-3xl border border-ink/20 bg-white/80 px-5 py-6 shadow-sm shadow-black/5 ring-1 ring-ink/10 backdrop-blur-md"
                : "mt-6 rounded-3xl border border-ink/20 bg-white/80 px-5 py-6 shadow-sm shadow-black/5 ring-1 ring-ink/10 backdrop-blur-md"
            }
          >
            <p className="text-sm font-medium text-ink">{emptyTitle}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">
              {emptyBody}
            </p>
          </div>
        ) : (
          <ul
            className={cn(
              layout === "grid"
                ? "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
                : "flex snap-x snap-mandatory gap-3 overflow-x-auto scrollbar-none",
              layout === "grid"
                ? compact
                  ? "pb-1"
                  : "mt-6"
                : compact
                  ? "-mx-4 scroll-px-4 px-4 pb-1"
                  : "mt-6 pb-1",
            )}
          >
            {items.map((item) => (
              <li
                key={item.chapterId}
                className={layout === "grid" ? "min-w-0" : "w-40 shrink-0 snap-start"}
              >
                <TastingThumb
                  item={item}
                  synopsisOpen={synopsisId === item.chapterId}
                  onOpenSynopsis={() => setSynopsisId(item.chapterId)}
                  onCloseSynopsis={closeSynopsis}
                  onOpen={() => openChapter(item.chapterId)}
                />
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

function TastingThumb({
  item,
  synopsisOpen,
  onOpenSynopsis,
  onCloseSynopsis,
  onOpen,
}: {
  item: TastingListItem;
  synopsisOpen: boolean;
  onOpenSynopsis: () => void;
  onCloseSynopsis: () => void;
  onOpen: () => void;
}) {
  const isNew = useTastingIsNew(item.chapterId);

  return (
    <article className="flex h-full flex-col gap-2">
      <header className="min-w-0">
        <AuthorLink
          authorId={item.authorId}
          name={item.authorName}
          image={item.authorImage}
        />
      </header>
      <div className="relative aspect-2/3 overflow-hidden rounded-r-xl rounded-l-md bg-ink shadow-lg shadow-black/20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bookThumbSrc(item.chapterId)}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-ink/25"
        />
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 z-0"
          aria-label={
            isNew
              ? `Abrir degustação de ${item.bookTitle}, novo`
              : `Abrir degustação de ${item.bookTitle}`
          }
        />
        {isNew ? (
          <span className="pointer-events-none absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-paper px-2 py-0.5 text-[10px] font-medium tracking-[0.16em] text-ink uppercase shadow-md shadow-black/25">
            Novo
          </span>
        ) : null}
        <div className="absolute top-2 left-2 z-10">
          <TastingSynopsisButton
            bookTitle={item.bookTitle}
            synopsis={item.synopsis}
            publishedAt={item.createdAt}
            open={synopsisOpen}
            onOpen={onOpenSynopsis}
            onClose={onCloseSynopsis}
          />
        </div>
        <div className="absolute top-2 right-2 z-10">
          <LibrarySaveButton
            chapterId={item.chapterId}
            saved={item.saved}
            tone="cover"
          />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-2 pl-3">
          <div className="rounded-md bg-ink/90 px-2.5 py-2 text-paper shadow-sm shadow-black/20">
            <p className="text-[10px] font-medium tracking-[0.18em] text-paper/70 uppercase">
              {tastingFormLabel(item.templateId)}
            </p>
            <p className="mt-1 line-clamp-3 text-[13px] leading-snug font-medium tracking-tight">
              {item.bookTitle}
            </p>
          </div>
        </div>
      </div>
      <TastingBookActions item={item} onOpen={onOpen} />
    </article>
  );
}

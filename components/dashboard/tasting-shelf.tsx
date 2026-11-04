"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { AuthorLink } from "@/components/dashboard/author-link";
import { LibrarySaveButton } from "@/components/dashboard/library-save-button";
import { TastingBookActions } from "@/components/dashboard/tasting-book-actions";
import { TastingSynopsisButton } from "@/components/dashboard/tasting-synopsis-button";
import { TastingReader } from "@/components/dashboard/tasting-reader";
import { sortTastingsByNewest, tastingFormLabel } from "@/lib/tasting/categorize";
import { isTastingPassageChapter, MAX_TASTING_WORDS } from "@/lib/tasting/constants";
import { bookThumbSrc } from "@/lib/tasting/covers";
import {
  markTastingOpenedInSession,
  useTastingIsNew,
} from "@/lib/tasting/opened-session";
import type { TastingListItem } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

export function TastingShelf({
  items,
  suggestions = [],
  vacant = false,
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
  suggestions?: TastingListItem[];
  vacant?: boolean;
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
  const orderedItems = useMemo(() => sortTastingsByNewest(items), [items]);
  const description =
    subtitle ??
    `Capítulos inteiros liberados pelos autores, até ${MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras. Abertos para qualquer pessoa da SAPIMO.`;
  const showVacant = vacant && orderedItems.length === 0;
  const rowItems = showVacant ? suggestions : orderedItems;
  const pool = useMemo(() => {
    const seen = new Set<string>();
    return [...orderedItems, ...suggestions].filter((item) => {
      if (seen.has(item.chapterId)) return false;
      seen.add(item.chapterId);
      return true;
    });
  }, [orderedItems, suggestions]);

  return (
    <>
      <section
        id={id}
        className={cn(
          "min-w-0 max-w-full overflow-x-clip overflow-y-clip",
          !compact && "mb-10",
        )}
      >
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

        {!showVacant && orderedItems.length === 0 ? (
          <div
            className={
              compact
                ? "rounded-3xl border border-ink/20 bg-white/80 px-5 py-6 shadow-sm shadow-black/5 ring-1 ring-ink/10 backdrop-blur-md"
                : "mt-6 rounded-3xl border border-ink/20 bg-white/80 px-5 py-6 shadow-sm shadow-black/5 ring-1 ring-ink/10 backdrop-blur-md"
            }
          >
            <p className="text-sm font-medium text-ink">{emptyTitle}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">{emptyBody}</p>
          </div>
        ) : layout === "grid" ? (
          <ul
            className={cn(
              "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4",
              compact ? "pb-1" : "mt-6",
            )}
          >
            {orderedItems.map((item) => (
              <li key={item.chapterId} className="min-w-0">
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
        ) : (
          <ShelfScroller
            scrollKey={rowItems.map((item) => item.chapterId).join("|")}
            className={cn(
              compact ? "-mx-4 scroll-px-4 px-4 pb-1" : "mt-6 pb-1",
            )}
          >
            {showVacant ? (
              <li className="flex w-56 shrink-0 snap-start">
                <VacantCategoryCard title={title} hasSuggestions={rowItems.length > 0} />
              </li>
            ) : null}
            {rowItems.map((item) => (
              <li key={item.chapterId} className="w-40 shrink-0 snap-start">
                <TastingThumb
                  item={item}
                  synopsisOpen={synopsisId === item.chapterId}
                  onOpenSynopsis={() => setSynopsisId(item.chapterId)}
                  onCloseSynopsis={closeSynopsis}
                  onOpen={() => openChapter(item.chapterId)}
                />
              </li>
            ))}
          </ShelfScroller>
        )}
      </section>

      {openId ? (
        <TastingReader
          chapterId={openId}
          preview={pool.find((item) => item.chapterId === openId)}
          onClose={() => setOpenId(null)}
        />
      ) : null}
    </>
  );
}

function VacantCategoryCard({
  title,
  hasSuggestions,
}: {
  title: string;
  hasSuggestions: boolean;
}) {
  return (
    <div className="flex h-full min-h-80 flex-col justify-center rounded-3xl border border-ink/20 bg-white/80 px-4 py-5 shadow-sm shadow-black/5 ring-1 ring-ink/10">
      <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
        {title}
      </p>
      <p className="mt-3 text-sm font-medium leading-snug text-ink">
        Ninguém publicou nenhum texto nesta categoria ainda.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink/65">
        {hasSuggestions
          ? "Ao lado, obras sugeridas de acordo com a sua leitura."
          : "Quando um autor puser um texto em degustação, ele aparece nesta fileira."}
      </p>
    </div>
  );
}

function ShelfScroller({
  children,
  scrollKey,
  className,
}: {
  children: ReactNode;
  scrollKey: string;
  className?: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const drag = useRef({
    active: false,
    dragging: false,
    moved: false,
    startX: 0,
    scrollLeft: 0,
  });

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.scrollLeft = 0;
    const frame = requestAnimationFrame(() => {
      if (ref.current) ref.current.scrollLeft = 0;
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollKey]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    function onWheel(event: WheelEvent) {
      const scroller = ref.current;
      if (!scroller) return;
      const max = scroller.scrollWidth - scroller.clientWidth;
      if (max <= 1) return;
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const atStart = scroller.scrollLeft <= 0 && delta < 0;
      const atEnd = scroller.scrollLeft >= max - 1 && delta > 0;
      if (atStart || atEnd) return;
      event.preventDefault();
      scroller.scrollLeft += delta;
    }

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const scroller = ref.current;
    if (!scroller) return;
    drag.current = {
      active: true,
      dragging: false,
      moved: false,
      startX: event.clientX,
      scrollLeft: scroller.scrollLeft,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLUListElement>) {
    const scroller = ref.current;
    const state = drag.current;
    if (!scroller || !state.active) return;
    const delta = event.clientX - state.startX;
    if (!state.dragging) {
      if (Math.abs(delta) < 8) return;
      state.dragging = true;
      state.moved = true;
      scroller.setPointerCapture(event.pointerId);
    }
    scroller.scrollLeft = state.scrollLeft - delta;
  }

  function stopDrag() {
    drag.current.active = false;
    drag.current.dragging = false;
  }

  function onClickCapture(event: MouseEvent<HTMLUListElement>) {
    if (!drag.current.moved) return;
    event.preventDefault();
    event.stopPropagation();
    drag.current.moved = false;
  }

  return (
    <ul
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onClickCapture={onClickCapture}
      className={cn(
        "flex w-full min-w-0 max-w-full snap-x snap-proximity gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain [overflow-anchor:none] scrollbar-none",
        className,
      )}
    >
      {children}
    </ul>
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
  const storedNew = useTastingIsNew(item.chapterId);
  const [dismissed, setDismissed] = useState(false);
  const isNew = storedNew && !dismissed;
  const passageTitle = isTastingPassageChapter(item.chapterId)
    ? item.chapterTitle.trim()
    : "";
  const coverTitle = passageTitle || item.bookTitle;

  function open() {
    setDismissed(true);
    onOpen();
  }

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
          onClick={open}
          className="absolute inset-0 z-0"
          aria-label={
            isNew
              ? `Abrir degustação de ${coverTitle}, novo`
              : `Abrir degustação de ${coverTitle}`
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
              {coverTitle}
            </p>
            {passageTitle ? (
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug font-normal text-paper/80">
                ({item.bookTitle})
              </p>
            ) : null}
          </div>
        </div>
      </div>
      <TastingBookActions item={item} onOpen={open} />
    </article>
  );
}

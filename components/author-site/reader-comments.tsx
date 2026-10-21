"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReaderComment } from "@/lib/author-site/reader-comments";
import type { AuthorPageData } from "@/lib/author-site/page-data";
import { cn } from "@/lib/utils";

export function ReaderComments({
  comments,
  theme,
}: {
  comments: ReaderComment[];
  theme: AuthorPageData["theme"];
}) {
  const scroller = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ prev: false, next: false });

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const update = () => {
      const max = node.scrollWidth - node.clientWidth;
      setEdges({
        prev: node.scrollLeft > 8,
        next: max > 8 && node.scrollLeft < max - 8,
      });
    };
    update();
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [comments]);

  if (comments.length === 0) return null;

  function move(direction: -1 | 1) {
    const node = scroller.current;
    const card = node?.querySelector("li");
    if (!node || !card) return;
    const gap = 16;
    node.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: "smooth",
    });
  }

  return (
    <section
      id="comentarios"
      aria-labelledby="comentarios-titulo"
      className={cn(
        "scroll-mt-24 px-4 py-16 md:px-8 md:py-24",
        theme.bgColor,
        theme.fontFamily,
      )}
    >
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-current/50 uppercase">
              Leitores
            </p>
            <h2
              id="comentarios-titulo"
              className="mt-2 text-3xl font-medium tracking-tight md:text-4xl"
            >
              Comentários de leitores
            </h2>
          </div>
          {comments.length > 1 ? (
            <div className="flex shrink-0 gap-2">
              <CarouselButton
                label="Comentário anterior"
                disabled={!edges.prev}
                onClick={() => move(-1)}
              >
                <ChevronLeft className="size-4" />
              </CarouselButton>
              <CarouselButton
                label="Próximo comentário"
                disabled={!edges.next}
                onClick={() => move(1)}
              >
                <ChevronRight className="size-4" />
              </CarouselButton>
            </div>
          ) : null}
        </div>

        <ul
          ref={scroller}
          className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="w-full shrink-0 snap-start md:w-[calc(50%-0.5rem)]"
            >
              <article
                className={cn(
                  "flex h-full min-h-56 flex-col justify-between rounded-[28px] border border-current/15 p-6 md:p-8",
                  theme.dark ? "bg-white/10" : "bg-white/75",
                )}
              >
                <p className="text-[17px] leading-8 whitespace-pre-wrap">
                  “{comment.body.trim()}”
                </p>
                <div className="mt-8 flex items-center gap-3">
                  <ReaderMark name={comment.readerName} image={comment.readerImage} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{comment.readerName}</p>
                    <p className="truncate text-xs text-current/55">{comment.bookTitle}</p>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function CarouselButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-10 items-center justify-center rounded-full border border-current/20 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function ReaderMark({ name, image }: { name: string; image: string | null }) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        className="size-10 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-current/10 text-sm font-medium">
      {name.slice(0, 1).toUpperCase() || "L"}
    </span>
  );
}

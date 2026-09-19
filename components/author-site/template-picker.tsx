"use client";

import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import {
  AUTHOR_SITE_TEMPLATES,
  type AuthorSiteTemplateId,
} from "@/lib/author-site/page-data";
import { PaperScene } from "@/components/shell/paper-scene";
import { cn } from "@/lib/utils";

export function AuthorSiteTemplatePicker({
  selectedId,
  onSelect,
}: {
  selectedId?: AuthorSiteTemplateId;
  onSelect: (id: AuthorSiteTemplateId) => void;
}) {
  return (
    <PaperScene className="flex-col overflow-x-hidden">
      <div className="mx-auto flex min-h-dvh w-full min-w-0 max-w-5xl flex-col px-6 py-8 sm:px-8">
        <div className="flex items-center gap-3">
          <Link
            href={ORIGINAIS_HREF}
            aria-label="Voltar aos originais"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/80 hover:text-ink"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Meu Site
            </p>
            <h1 className="text-xl font-medium tracking-tight text-ink sm:text-2xl">
              Escolha um modelo
            </h1>
          </div>
        </div>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65">
          A miniatura mostra o layout publicado. Depois você edita textos e
          imagens direto na página.
        </p>

        <TemplateCarousel selectedId={selectedId} onSelect={onSelect} />
      </div>
    </PaperScene>
  );
}

function TemplateCarousel({
  selectedId,
  onSelect,
}: {
  selectedId?: AuthorSiteTemplateId;
  onSelect: (id: AuthorSiteTemplateId) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({
    active: false,
    dragging: false,
    moved: false,
    startX: 0,
    scrollLeft: 0,
  });

  const handlePointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    dragRef.current = {
      active: true,
      dragging: false,
      moved: false,
      startX: event.clientX,
      scrollLeft: scroller.scrollLeft,
    };
  }, []);

  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const scroller = scrollerRef.current;
    const drag = dragRef.current;
    if (!scroller || !drag.active) return;
    const delta = event.clientX - drag.startX;
    if (!drag.dragging) {
      if (Math.abs(delta) < 8) return;
      drag.dragging = true;
      drag.moved = true;
      scroller.setPointerCapture(event.pointerId);
    }
    scroller.scrollLeft = drag.scrollLeft - delta;
  }, []);

  const stopDrag = useCallback(() => {
    dragRef.current.active = false;
    dragRef.current.dragging = false;
  }, []);

  const handleClickCapture = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (!dragRef.current.moved) return;
    event.preventDefault();
    event.stopPropagation();
    dragRef.current.moved = false;
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    function onWheel(event: WheelEvent) {
      const node = scrollerRef.current;
      if (!node) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      node.scrollLeft += event.deltaY;
    }

    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => scroller.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div
      ref={scrollerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onClickCapture={handleClickCapture}
      className="mt-10 -mx-6 min-w-0 cursor-grab touch-pan-x overflow-x-auto px-6 select-none scrollbar-none active:cursor-grabbing"
    >
      <ul className="flex w-max gap-5 pr-6">
        {AUTHOR_SITE_TEMPLATES.map((template) => {
          const selected = selectedId === template.id;
          return (
            <li key={template.id} className="w-64 shrink-0 sm:w-72">
              <button
                type="button"
                onClick={() => onSelect(template.id)}
                className={cn(
                  "group flex w-full flex-col overflow-hidden rounded-3xl border text-left shadow-sm shadow-black/5 backdrop-blur-md transition",
                  selected
                    ? "border-ink/25 bg-white/90 ring-1 ring-ink/15"
                    : "border-white/50 bg-white/55 hover:bg-white/80",
                )}
              >
                <div className="aspect-3/4 overflow-hidden border-b border-ink/10 bg-[#e8e8e8]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={template.thumbnail}
                    alt={`Miniatura do modelo ${template.name}`}
                    draggable={false}
                    className="pointer-events-none size-full object-cover object-top"
                  />
                </div>
                <div className="flex items-start gap-3 p-4">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-medium tracking-[0.2em] text-ink/45 uppercase">
                      {template.kicker}
                    </span>
                    <span className="mt-1 block text-sm font-medium text-ink">
                      {template.name}
                    </span>
                    <span className="mt-1 block text-[12px] leading-relaxed text-ink/60">
                      {template.description}
                    </span>
                  </span>
                  {selected ? (
                    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                      <Check className="size-3.5" strokeWidth={2} />
                    </span>
                  ) : null}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

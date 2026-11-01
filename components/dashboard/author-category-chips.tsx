"use client";

import { useEffect, useRef, useState } from "react";
import { dashboardScroller } from "@/lib/navigation/place";
import { cn } from "@/lib/utils";

export function AuthorCategoryChips({
  items,
}: {
  items: { id: string; label: string }[];
}) {
  const [solid, setSolid] = useState(false);
  const anchored = useRef(false);
  const leftTop = useRef(false);

  useEffect(() => {
    const node = dashboardScroller();
    if (!node) return;

    function onScroll() {
      const scroller = dashboardScroller();
      if (!scroller) return;
      const atTop = scroller.scrollTop <= 8;
      if (!atTop) leftTop.current = true;
      if (atTop && leftTop.current) {
        anchored.current = false;
        leftTop.current = false;
      }
      setSolid(anchored.current || !atTop);
    }

    onScroll();
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, []);

  if (items.length === 0) return null;

  function scrollTo(id: string) {
    const target = document.getElementById(id);
    const scroller = dashboardScroller();
    if (!target || !scroller) return;

    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const header = scroller.querySelector(":scope > header");
    const headerHeight =
      header instanceof HTMLElement && getComputedStyle(header).display !== "none"
        ? header.getBoundingClientRect().height
        : 0;
    const chips = document.getElementById("perfil-categorias");
    const chipHeight = chips?.getBoundingClientRect().height ?? 0;
    const top = Math.max(
      0,
      target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop -
        headerHeight -
        chipHeight,
    );

    if (top > 8) {
      anchored.current = true;
      setSolid(true);
    }
    scroller.scrollTo({ top, behavior: "smooth" });
  }

  return (
    <nav
      id="perfil-categorias"
      aria-label="Categorias do perfil"
      className={cn(
        "sticky top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-20 -mx-4 mb-6 px-4 py-3 transition-colors duration-200 md:top-0 md:mx-0 md:px-0",
        solid ? "bg-white shadow-sm shadow-black/5 md:bg-transparent md:shadow-none" : "bg-transparent",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 -top-8 bottom-0 hidden md:block",
          solid && "bg-white shadow-sm shadow-black/5",
        )}
      />
      <ul className="relative flex gap-2 overflow-x-auto pr-1 scrollbar-none md:pr-16">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <button
              type="button"
              onClick={() => scrollTo(item.id)}
              className="rounded-full border border-white/50 bg-white/70 px-3.5 py-2 text-[13px] font-medium tracking-tight text-ink/75 shadow-sm shadow-black/5 transition hover:bg-white hover:text-ink"
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

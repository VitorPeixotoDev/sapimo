"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export type BibliotecaAnchor = {
  id: string;
  label: string;
};

export function BibliotecaSectionNav({
  items,
}: {
  items: BibliotecaAnchor[];
}) {
  const [active, setActive] = useState(items[0]?.id);

  function scrollTo(id: string) {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Seções da biblioteca"
      className="mt-3 hidden flex-col gap-1 md:flex"
    >
      {items.map((item) => {
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => scrollTo(item.id)}
            aria-current={isActive ? "location" : undefined}
            className={cn(
              "rounded-2xl px-3 py-2 text-left text-sm transition",
              isActive
                ? "bg-white/80 font-medium text-ink ring-1 ring-ink/15"
                : "text-ink/65 hover:bg-white/50 hover:text-ink",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

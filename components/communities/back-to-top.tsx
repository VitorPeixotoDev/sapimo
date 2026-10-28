"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { dashboardScroller } from "@/lib/navigation/place";

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = dashboardScroller();
    if (!node) return;

    const onScroll = () => setVisible(node.scrollTop > 280);
    onScroll();
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      aria-label="Voltar ao topo"
      onClick={() => dashboardScroller()?.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex size-11 items-center justify-center rounded-full bg-ink text-paper shadow-lg shadow-black/15 md:right-8 md:bottom-8"
    >
      <ArrowUp className="size-5" strokeWidth={1.8} />
    </button>
  );
}

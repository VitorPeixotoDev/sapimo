"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "estrutura" as const, label: "Estrutura" },
  { id: "trama" as const, label: "Trama" },
];

const TONE = {
  sidebar: {
    active:
      "border-transparent bg-sidebar-accent font-medium text-sidebar-accent-foreground",
    idle: "border-transparent text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
  },
  paper: {
    active: "border-ink/25 bg-white/80 font-medium text-ink ring-1 ring-ink/15",
    idle: "border-transparent text-ink/45 hover:bg-white/50 hover:text-ink/70",
  },
} as const;

export function EditorSectionTabs({
  docId,
  active,
  tone = "sidebar",
  className,
}: {
  docId: string;
  active: "estrutura" | "trama";
  tone?: keyof typeof TONE;
  className?: string;
}) {
  const colors = TONE[tone];

  return (
    <nav
      aria-label="Seções do original"
      className={cn("flex items-center gap-1", className)}
    >
      {TABS.map((tab) => {
        const selected = tab.id === active;
        const href =
          tab.id === "trama" ? `/editor/${docId}/trama` : `/editor/${docId}`;

        return (
          <Link
            key={tab.id}
            href={href}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "rounded-lg border px-2.5 py-1 text-sm transition",
              selected ? colors.active : colors.idle,
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

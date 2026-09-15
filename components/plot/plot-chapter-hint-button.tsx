"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { TemplateHintDialog } from "@/components/plot/template-hint-dialog";
import type { TemplateChapterHint } from "@/lib/manuscript/templates";
import { cn } from "@/lib/utils";

export function PlotChapterHintButton({
  hint,
  label,
  className,
}: {
  hint: TemplateChapterHint;
  label: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label={`Ver sugestão de ${label}`}
        title="Ver sugestão da estrutura"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        className={cn(
          "inline-flex size-6 shrink-0 items-center justify-center rounded-xl text-ink/40 transition hover:bg-white/80 hover:text-[#c4843c]",
          className,
        )}
      >
        <Lightbulb className="size-3.5" strokeWidth={1.6} />
      </button>
      {open ? (
        <TemplateHintDialog hint={hint} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}

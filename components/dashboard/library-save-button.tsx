"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Bookmark, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleLibrarySave } from "@/src/actions/library";

export function LibrarySaveButton({
  chapterId,
  saved,
  tone = "light",
}: {
  chapterId: string;
  saved: boolean;
  tone?: "light" | "cover" | "ghost";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [optimisticSaved, setOptimisticSaved] = useState(saved);
  const [error, setError] = useState<string>();

  useEffect(() => {
    setOptimisticSaved(saved);
  }, [saved]);

  const label = optimisticSaved
    ? "Remover da biblioteca"
    : "Salvar na biblioteca";

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (pending) return;
        const next = !optimisticSaved;
        setOptimisticSaved(next);
        setError(undefined);
        startTransition(async () => {
          const result = await toggleLibrarySave(chapterId);
          if (!result.ok) {
            setOptimisticSaved(!next);
            setError(result.error ?? "Não foi possível salvar.");
            return;
          }
          setOptimisticSaved(result.saved);
          router.refresh();
        });
      }}
      disabled={pending}
      aria-pressed={optimisticSaved}
      aria-label={label}
      title={error ?? label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full transition",
        tone === "ghost"
          ? "text-current hover:bg-current/10"
          : "shadow-md shadow-black/25",
        tone === "cover"
          ? optimisticSaved
            ? "bg-ink text-paper hover:bg-black"
            : "bg-ink/85 text-paper hover:bg-ink"
          : tone === "ghost"
            ? ""
            : optimisticSaved
              ? "border border-ink/25 bg-ink text-paper hover:bg-ink/90"
              : "border border-white/50 bg-white/70 text-ink/70 hover:bg-white hover:text-ink",
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Bookmark
          className="size-4"
          strokeWidth={1.6}
          fill={optimisticSaved ? "currentColor" : "none"}
        />
      )}
    </button>
  );
}

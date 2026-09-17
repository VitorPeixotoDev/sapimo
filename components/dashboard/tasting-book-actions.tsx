"use client";

import { useEffect, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Eye,
  Loader2,
  MessageCircle,
  Share2,
} from "lucide-react";
import { RostinhoMini } from "@/components/dashboard/tasting-rating-face";
import { authorProfileHref } from "@/lib/authors/paths";
import { estadoPorValor } from "@/lib/tasting/rating";
import type { TastingListItem } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";
import { toggleLibrarySave } from "@/src/actions/library";
import { shareTastingChapter } from "@/src/actions/tasting";

export function TastingBookActions({
  item,
  onOpen,
}: {
  item: TastingListItem;
  onOpen: () => void;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(item.saved);
  const [saveCount, setSaveCount] = useState(item.saveCount);
  const [shareCount, setShareCount] = useState(item.shareCount);
  const [shareError, setShareError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [pendingSave, startSave] = useTransition();
  const [pendingShare, startShare] = useTransition();

  useEffect(() => {
    setSaved(item.saved);
    setSaveCount(item.saveCount);
    setShareCount(item.shareCount);
  }, [item.saved, item.saveCount, item.shareCount]);

  const satisfactionLabel = item.satisfaction
    ? estadoPorValor(item.satisfaction).label
    : "Ainda sem avaliação";

  return (
    <footer
      aria-label="Ações da degustação"
      className="grid grid-cols-5 items-start"
    >
      <Stat
        as="div"
        label={`${formatStat(item.viewCount)} visualizações`}
        value={item.viewCount}
      >
        <Eye className="size-3.5" strokeWidth={1.7} />
      </Stat>

      <Stat
        label={shareError ?? `${formatStat(shareCount)} recomendações`}
        value={shareCount}
        pending={pendingShare}
        onClick={() => {
          if (pendingShare) return;
          setShareError(undefined);
          startShare(async () => {
            const result = await recommendTasting(item);
            if (!result.ok) {
              if (result.cancelled) return;
              setShareError(result.error ?? "Não foi possível compartilhar.");
              return;
            }
            setShareCount((count) => count + 1);
            router.refresh();
          });
        }}
      >
        <Share2 className="size-3.5" strokeWidth={1.7} />
      </Stat>

      <Stat
        label={saveError ?? `${formatStat(saveCount)} estantes`}
        value={saveCount}
        pending={pendingSave}
        pressed={saved}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (pendingSave) return;
          const next = !saved;
          setSaved(next);
          setSaveCount((count) => Math.max(0, count + (next ? 1 : -1)));
          setSaveError(undefined);
          startSave(async () => {
            const result = await toggleLibrarySave(item.chapterId);
            if (!result.ok) {
              setSaved(!next);
              setSaveCount((count) => Math.max(0, count + (next ? -1 : 1)));
              setSaveError(result.error ?? "Não foi possível salvar.");
              return;
            }
            setSaved(result.saved);
            router.refresh();
          });
        }}
      >
        <Bookmark
          className="size-3.5"
          strokeWidth={1.7}
          fill={saved ? "currentColor" : "none"}
        />
      </Stat>

      <Stat
        label={`${formatStat(item.commentCount)} comentários`}
        value={item.commentCount}
        onClick={onOpen}
      >
        <MessageCircle className="size-3.5" strokeWidth={1.7} />
      </Stat>

      <button
        type="button"
        title={`Satisfação: ${satisfactionLabel}`}
        aria-label={`Satisfação: ${satisfactionLabel}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onOpen();
        }}
        className="flex h-9 flex-col items-center justify-center text-ink/55 transition hover:text-ink"
      >
        {item.satisfaction != null ? (
          <RostinhoMini estado={item.satisfaction} />
        ) : (
          <span
            aria-hidden
            className="size-4 rounded-full border border-dashed border-ink/25"
          />
        )}
      </button>
    </footer>
  );
}

function Stat({
  as = "button",
  label,
  value,
  pending = false,
  pressed,
  onClick,
  children,
}: {
  as?: "button" | "div";
  label: string;
  value: number;
  pending?: boolean;
  pressed?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) {
  const className = cn(
    "flex h-9 min-w-0 flex-col items-center justify-center gap-0.5 text-ink/55",
    as === "button" && "transition hover:text-ink",
    pressed && "text-ink",
  );

  const content = (
    <>
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : children}
      <span className="max-w-full truncate text-[10px] leading-none font-medium tabular-nums">
        {formatStat(value)}
      </span>
    </>
  );

  if (as === "div") {
    return (
      <div title={label} aria-label={label} className={className}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={pending}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick?.(event);
      }}
      className={className}
    >
      {content}
    </button>
  );
}

function formatStat(value: number) {
  if (value < 1000) return String(value);
  const mil = value / 1000;
  const compact =
    mil >= 10 ? String(Math.round(mil)) : mil.toFixed(1).replace(".", ",");
  return `${compact} mil`;
}

async function recommendTasting(item: TastingListItem) {
  const url =
    typeof window === "undefined"
      ? authorProfileHref(item.authorId)
      : `${window.location.origin}${authorProfileHref(item.authorId)}`;
  const text = `Deguste “${item.bookTitle}” de ${item.authorName} na SAPIMO.`;

  try {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({
        title: item.bookTitle,
        text,
        url,
      });
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(`${text} ${url}`);
    } else {
      return { ok: false as const, error: "Não foi possível compartilhar." };
    }
  } catch (error) {
    if (isShareCancelled(error)) {
      return { ok: false as const, cancelled: true as const };
    }
    return { ok: false as const, error: "Não foi possível compartilhar." };
  }

  const result = await shareTastingChapter(item.chapterId);
  if (!result.ok) {
    return { ok: false as const, error: result.error };
  }
  return { ok: true as const };
}

function isShareCancelled(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "AbortError"
  );
}

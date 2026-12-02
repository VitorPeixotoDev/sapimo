"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { reviewHref } from "@/lib/review-clubs/paths";
import { shareUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export function ReviewShareButton({
  slug,
  reviewId,
  title,
  excerpt = "",
  className,
}: {
  slug: string;
  reviewId: string;
  title: string;
  excerpt?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const label = title.trim() || "Resenha";

  async function share() {
    const url = shareUrl(reviewHref(slug, reviewId));
    const text = excerpt.trim() || `Resenha ${label} no Sapimo`;
    const payload = { title: label, text, url };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(`${label}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(`${label}\n${url}`);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      } catch {
        setCopied(false);
      }
    }
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label={copied ? "Link da resenha copiado" : `Compartilhar ${label}`}
      title={copied ? "Link copiado" : "Compartilhar resenha"}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white/90 text-ink shadow-sm shadow-black/5 transition hover:bg-white",
        className,
      )}
    >
      {copied ? (
        <Check className="size-4" strokeWidth={1.8} />
      ) : (
        <Share2 className="size-4" strokeWidth={1.7} />
      )}
    </button>
  );
}

"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { communityHref } from "@/lib/communities/paths";
import { shareUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export function CommunityShareButton({
  slug,
  name,
  description = "",
  className,
}: {
  slug: string;
  name: string;
  description?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const title = name.trim() || "Comunidade";

  async function share() {
    const url = shareUrl(communityHref(slug));
    const text = description.trim() || `Comunidade ${title} no Sapimo`;
    const payload = { title, text, url };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(`${title}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(`${title}\n${url}`);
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
      aria-label={copied ? "Link da comunidade copiado" : `Compartilhar ${title}`}
      title={copied ? "Link copiado" : "Compartilhar comunidade"}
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

"use client";

import { useState, type MouseEvent } from "react";
import { Check, Share2 } from "lucide-react";
import { shopBookHref } from "@/lib/shop/paths";
import { shareUrl } from "@/lib/site";
import { shopShareText } from "@/lib/shop/share";
import type { ShopBook } from "@/lib/shop/types";
import { cn } from "@/lib/utils";

export function ShopShareButton({
  book,
  className,
  label = "Compartilhar",
}: {
  book: Pick<ShopBook, "id" | "title" | "subtitle" | "priceCents" | "synopsis">;
  className?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function share(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    const url = shareUrl(shopBookHref(book.id));
    const text = shopShareText(book);
    const payload = { title: book.title, text, url };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(`${book.title}\n${text}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(`${book.title}\n${text}\n${url}`);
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
      onClick={(event) => void share(event)}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium",
        className,
      )}
      aria-label={`Compartilhar ${book.title}`}
    >
      {copied ? (
        <Check className="size-4" strokeWidth={1.7} />
      ) : (
        <Share2 className="size-4" strokeWidth={1.7} />
      )}
      {label}
    </button>
  );
}

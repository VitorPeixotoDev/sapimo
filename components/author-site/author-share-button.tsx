"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function AuthorShareButton({
  href,
  name,
  className,
  label = "Compartilhar perfil",
}: {
  href: string | null;
  name: string;
  className?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const author = name.trim() || "Autor";

  async function share() {
    if (!href) return;
    const url = href.startsWith("http") ? href : `${window.location.origin}${href}`;
    const text = `Perfil de ${author}`;
    const payload = { title: author, text, url };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(`${author}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(`${author}\n${url}`);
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
      disabled={!href}
      title={href ? `Compartilhar o perfil de ${author}` : "Publique o site para compartilhar o perfil"}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-2xl border px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {copied ? (
        <Check className="size-3.5" strokeWidth={1.8} />
      ) : (
        <Share2 className="size-3.5" strokeWidth={1.6} />
      )}
      <span className="hidden sm:inline">{copied ? "Link copiado" : label}</span>
    </button>
  );
}

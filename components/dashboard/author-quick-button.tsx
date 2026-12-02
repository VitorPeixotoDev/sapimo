"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { PenLine } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AuthorQuickCard } from "@/lib/authors/quick-card";
import { cn } from "@/lib/utils";
import { loadAuthorQuickCard } from "@/src/actions/author-quick";

export function AuthorQuickButton({
  userId,
  tone = "default",
  className,
}: {
  userId: string;
  tone?: "default" | "inverse";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState<AuthorQuickCard | null>(null);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  function openCard(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
    if (card || loading) return;
    setLoading(true);
    setError(undefined);
    void loadAuthorQuickCard(userId)
      .then((result) => {
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setCard(result.card);
      })
      .catch(() => {
        setError("Não foi possível abrir as áreas deste autor.");
      })
      .finally(() => setLoading(false));
  }

  return (
    <>
      <button
        type="button"
        title="Autor"
        aria-label="Abrir informações e áreas do autor"
        aria-haspopup="dialog"
        aria-expanded={open}
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onClick={openCard}
        className={cn(
          "inline-flex size-6 shrink-0 items-center justify-center rounded-full transition",
          tone === "inverse"
            ? "bg-white/20 text-white hover:bg-white/30"
            : "bg-ink/10 text-ink hover:bg-ink/15",
          className,
        )}
      >
        <PenLine className="size-3.5" strokeWidth={1.7} aria-hidden />
        <span className="sr-only">Autor</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[min(32rem,calc(100dvh-2rem))] overflow-y-auto sm:max-w-md">
          <AuthorQuickBody card={card} loading={loading} error={error} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function AuthorQuickBody({
  card,
  loading,
  error,
}: {
  card: AuthorQuickCard | null;
  loading: boolean;
  error?: string;
}) {
  if (loading && !card) {
    return <p className="text-sm text-ink/60">Abrindo o autor…</p>;
  }
  if (error && !card) return <p className="text-sm text-[#a63b2c]">{error}</p>;
  if (!card) return null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{card.name}</DialogTitle>
        {card.username ? (
          <DialogDescription>@{card.username}</DialogDescription>
        ) : (
          <DialogDescription>Informações e áreas já publicadas por este autor.</DialogDescription>
        )}
      </DialogHeader>
      {card.facts.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {card.facts.map((fact) => (
            <li key={fact.label} className="text-sm text-ink">
              <span className="text-[11px] font-medium tracking-[0.14em] text-ink/45 uppercase">
                {fact.label}
              </span>
              <span className="mt-0.5 block leading-relaxed">{fact.value}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink/60">Nenhuma preferência preenchida ainda.</p>
      )}
      {card.areas.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {card.areas.map((area) => (
            <li key={area.id}>
              <Link
                href={area.href}
                target={area.blank ? "_blank" : undefined}
                rel={area.blank ? "noopener noreferrer" : undefined}
                className="flex flex-col rounded-2xl border border-ink/10 bg-white px-3 py-2.5 transition hover:bg-ink/5"
              >
                <span className="text-[11px] font-medium tracking-[0.14em] text-ink/45 uppercase">
                  {area.label}
                </span>
                <span className="truncate text-sm text-ink">{area.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink/60">Nenhuma área publicada ainda.</p>
      )}
      <Link href={card.profileHref} className="text-sm font-medium text-ink underline-offset-4 hover:underline">
        Ver perfil
      </Link>
    </>
  );
}

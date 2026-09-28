"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Store, X } from "lucide-react";
import { ShopBookDetail } from "@/components/shop/shop-book-detail";
import { ShopShareButton } from "@/components/shop/shop-share-button";
import { formatBrl } from "@/lib/shop/channels";
import { shopCoverSrc } from "@/lib/shop/paths";
import type { ShopBook } from "@/lib/shop/types";
import { listAuthorShopBooks } from "@/src/actions/shop";

export function AuthorShopModal({
  authorId,
  authorName,
  onClose,
}: {
  authorId: string;
  authorName?: string;
  onClose: () => void;
}) {
  const [books, setBooks] = useState<ShopBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ShopBook | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void listAuthorShopBooks(authorId).then((next) => {
      if (cancelled) return;
      setBooks(next);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [authorId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (selected) {
        setSelected(null);
        return;
      }
      onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, selected]);

  const name = authorName?.trim() || "o autor";

  return createPortal(
    <div className="fixed inset-0 z-70 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar loja"
        className="absolute inset-0"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="loja-do-autor-titulo"
        className="relative z-10 flex max-h-[min(88dvh,40rem)] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#f7f4ec] shadow-2xl shadow-black/20 sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink/10 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
              Loja
            </p>
            <h2
              id="loja-do-autor-titulo"
              className="mt-1 text-lg font-medium tracking-tight text-ink"
            >
              Livros de {name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink/60 hover:bg-ink/5"
          >
            <X className="size-4" strokeWidth={1.6} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex justify-center py-10 text-ink/50">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : books.length === 0 ? (
            <div className="flex flex-col items-start gap-2 py-6 text-ink/65">
              <Store className="size-5" strokeWidth={1.6} />
              <p className="text-sm leading-relaxed">
                {name} ainda não publicou livros nesta loja.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {books.map((book) => (
                <li key={book.id}>
                  <article className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white/70 p-2">
                    <button
                      type="button"
                      onClick={() => setSelected(book)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="block aspect-2/3 w-14 shrink-0 overflow-hidden rounded-xl bg-ink/5">
                        {book.hasCover ? (
                          <img
                            src={shopCoverSrc(book.id, book.updatedAt)}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink">
                          {book.title}
                        </span>
                        {book.subtitle ? (
                          <span className="mt-0.5 block truncate text-xs text-ink/55">
                            {book.subtitle}
                          </span>
                        ) : null}
                        {book.priceCents != null ? (
                          <span className="mt-1 block text-xs text-ink/70">
                            R$ {formatBrl(book.priceCents)}
                          </span>
                        ) : null}
                      </span>
                    </button>
                    <ShopShareButton
                      book={book}
                      label=""
                      className="size-10 shrink-0 rounded-full px-0 text-ink/60 hover:bg-ink/5"
                    />
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {selected ? (
        <ShopBookDetail
          book={selected}
          authorName={name}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>,
    document.body,
  );
}

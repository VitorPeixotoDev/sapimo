"use client";

import { X } from "lucide-react";
import { BookSaleLinks } from "@/components/shop/book-sale-links";
import { ShopShareButton } from "@/components/shop/shop-share-button";
import { formatBrl } from "@/lib/shop/channels";
import { shopCoverSrc } from "@/lib/shop/paths";
import { sanitizeSynopsisHtml } from "@/lib/shop/synopsis";
import type { ShopBook } from "@/lib/shop/types";

export function ShopBookDetail({
  book,
  authorName,
  onClose,
}: {
  book: ShopBook;
  authorName?: string;
  onClose: () => void;
}) {
  const synopsis = sanitizeSynopsisHtml(book.synopsis) ?? "";

  return (
    <div className="absolute inset-0 z-20 bg-ink/45">
      <button
        type="button"
        aria-label="Fechar detalhe do livro"
        className="absolute inset-0"
        onClick={onClose}
      />
      <article
        role="dialog"
        aria-modal="true"
        aria-labelledby="loja-livro-titulo"
        className="absolute inset-x-0 top-3 bottom-0 z-10 mx-auto flex w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-[#f7f4ec] shadow-2xl shadow-black/20 sm:top-4 sm:bottom-4 sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-6">
          <p className="text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
            Loja do Autor
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink"
          >
            <X className="size-5" strokeWidth={1.6} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6 sm:px-8 sm:pb-8">
          <div className="grid gap-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <div className="aspect-2/3 overflow-hidden rounded-2xl bg-ink/5">
              {book.hasCover ? (
                <img
                  src={shopCoverSrc(book.id, book.updatedAt)}
                  alt={`Capa de ${book.title}`}
                  className="size-full object-cover"
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <h2
                id="loja-livro-titulo"
                className="text-3xl font-medium tracking-tight text-ink"
              >
                {book.title}
              </h2>
              {book.subtitle ? (
                <p className="mt-2 text-lg leading-snug text-ink/70">{book.subtitle}</p>
              ) : null}
              {authorName ? (
                <p className="mt-3 text-sm text-ink/55">{authorName}</p>
              ) : null}
              {book.priceCents != null ? (
                <p className="mt-4 text-xl font-medium text-ink">
                  R$ {formatBrl(book.priceCents)}
                </p>
              ) : null}
              <div className="mt-5">
                <ShopShareButton book={book} className="bg-ink px-4 text-paper" />
              </div>
            </div>
          </div>

          {synopsis ? (
            <div
              className="mt-8 max-w-2xl text-base leading-7 text-ink/80 [&_em]:italic [&_p+p]:mt-4 [&_strong]:font-semibold"
              dangerouslySetInnerHTML={{ __html: synopsis }}
            />
          ) : null}

          <section className="mt-8 max-w-xl">
            <h3 className="text-sm font-medium text-ink">Onde comprar</h3>
            <div className="mt-3">
              <BookSaleLinks title={book.title} channels={book.channels} />
            </div>
          </section>
        </div>
      </article>
    </div>
  );
}

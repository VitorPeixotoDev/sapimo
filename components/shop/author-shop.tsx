"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Plus, Store, Trash2 } from "lucide-react";
import { BookForm } from "@/components/shop/book-form";
import { SectionFrame } from "@/components/dashboard/section-frame";
import { formatBrl, shopChannelOption } from "@/lib/shop/channels";
import { shopCoverSrc } from "@/lib/shop/paths";
import type { ShopBook } from "@/lib/shop/types";
import { deleteOwnedShopBook } from "@/src/actions/shop";

export function AuthorShop({ books: initialBooks }: { books: ShopBook[] }) {
  const router = useRouter();
  const [books, setBooks] = useState(initialBooks);
  const [editing, setEditing] = useState<ShopBook | null | "new">(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (editing !== null) {
    const book = editing === "new" ? null : editing;
    return (
      <BookForm
        key={book?.id ?? "new"}
        book={book}
        onCancel={() => setEditing(null)}
        onSaved={(saved) => {
          setBooks((current) => [
            saved,
            ...current.filter((item) => item.id !== saved.id),
          ]);
          setEditing(null);
          router.refresh();
        }}
      />
    );
  }

  return (
    <SectionFrame
      kicker="Presença"
      title="Loja do Autor"
      subtitle="Cada livro com capa, sinopse e os caminhos para quem quiser comprar."
      action={
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
        >
          <Plus className="size-4" strokeWidth={1.6} />
          Novo anúncio
        </button>
      }
    >
      {books.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-[28px] border border-dashed border-ink/15 bg-white/40 px-5 py-8">
          <Store className="size-5 text-ink/45" strokeWidth={1.6} />
          <p className="max-w-md text-sm leading-relaxed text-ink/65">
            Nenhum anúncio na loja ainda. Salve o primeiro livro para vê-lo
            aqui, em miniatura.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {books.map((book) => (
            <li key={book.id}>
              <article className="group relative">
                <button
                  type="button"
                  onClick={() => setEditing(book)}
                  className="w-full text-left"
                >
                  <span className="relative block aspect-2/3 overflow-hidden rounded-2xl border border-white/70 bg-ink/5 shadow-sm shadow-black/5">
                    {book.hasCover ? (
                      <img
                        src={shopCoverSrc(book.id, book.updatedAt)}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-ink/30">
                        <ImagePlus className="size-6" strokeWidth={1.4} />
                      </span>
                    )}
                  </span>
                  <span className="mt-2 block truncate text-sm font-medium text-ink">
                    {book.title}
                  </span>
                  {book.subtitle ? (
                    <span className="block truncate text-xs text-ink/55">
                      {book.subtitle}
                    </span>
                  ) : null}
                  {book.priceCents != null ? (
                    <span className="mt-1 block truncate text-xs text-ink/70">
                      R$ {formatBrl(book.priceCents)}
                    </span>
                  ) : null}
                  <span className="mt-1 block truncate text-[11px] text-ink/45">
                    {book.channels.length === 0
                      ? "Sem canais de venda"
                      : book.channels
                          .map((channel) => shopChannelOption(channel.kind).label)
                          .join(" · ")}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={
                    confirmId === book.id
                      ? `Confirmar exclusão de ${book.title}`
                      : `Excluir ${book.title}`
                  }
                  disabled={pendingId === book.id}
                  onClick={() => {
                    if (confirmId !== book.id) {
                      setConfirmId(book.id);
                      return;
                    }
                    setPendingId(book.id);
                    void deleteOwnedShopBook(book.id).then((result) => {
                      setPendingId(null);
                      setConfirmId(null);
                      if (!result.ok) return;
                      setBooks((current) =>
                        current.filter((item) => item.id !== book.id),
                      );
                      router.refresh();
                    });
                  }}
                  className="absolute top-2 right-2 inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-white/70 bg-white/90 px-2 text-ink/55 shadow-sm transition hover:text-ink"
                >
                  {pendingId === book.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : confirmId === book.id ? (
                    <span className="text-[10px] font-medium">Excluir</span>
                  ) : (
                    <Trash2 className="size-3.5" strokeWidth={1.6} />
                  )}
                </button>
              </article>
            </li>
          ))}
        </ul>
      )}
    </SectionFrame>
  );
}

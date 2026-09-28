import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookSaleLinks } from "@/components/shop/book-sale-links";
import { ShopBookClose } from "@/components/shop/shop-book-close";
import { ShopShareButton } from "@/components/shop/shop-share-button";
import { PaperScene } from "@/components/shell/paper-scene";
import { formatBrl } from "@/lib/shop/channels";
import { getPublicShopBook } from "@/lib/shop/dal";
import { shopCoverSrc } from "@/lib/shop/paths";
import { shopShareText } from "@/lib/shop/share";
import { sanitizeSynopsisHtml } from "@/lib/shop/synopsis";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bookId: string }>;
}): Promise<Metadata> {
  const { bookId } = await params;
  const book = await getPublicShopBook(bookId);
  if (!book) return { title: "Livro · SAPIMO" };

  const description = shopShareText(book);
  const origin = await requestOrigin();
  const image = book.hasCover
    ? `${origin}${shopCoverSrc(book.id, book.updatedAt)}`
    : undefined;

  return {
    metadataBase: new URL(origin),
    title: `${book.title} · SAPIMO`,
    description,
    openGraph: {
      title: book.title,
      description,
      type: "book",
      images: image ? [{ url: image, alt: book.title }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: book.title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ShopBookPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;
  const book = await getPublicShopBook(bookId);
  if (!book) notFound();

  const synopsis = sanitizeSynopsisHtml(book.synopsis) ?? "";

  return (
    <PaperScene className="items-start justify-center px-4 py-8 sm:px-6">
      <article className="w-full max-w-3xl rounded-[28px] border border-white/70 bg-white/75 p-5 shadow-sm shadow-black/5 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
            Loja do Autor
          </p>
          <ShopBookClose />
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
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
            <h1 className="text-3xl font-medium tracking-tight text-ink">
              {book.title}
            </h1>
            {book.subtitle ? (
              <p className="mt-2 text-lg leading-snug text-ink/70">{book.subtitle}</p>
            ) : null}
            <p className="mt-3 text-sm text-ink/55">{book.authorName}</p>
            {book.priceCents != null ? (
              <p className="mt-4 text-xl font-medium text-ink">
                R$ {formatBrl(book.priceCents)}
              </p>
            ) : null}
            <div className="mt-5">
              <ShopShareButton
                book={book}
                className="bg-ink px-4 text-paper"
              />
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
          <h2 className="text-sm font-medium text-ink">Onde comprar</h2>
          <div className="mt-3">
            <BookSaleLinks title={book.title} channels={book.channels} />
          </div>
        </section>

        <Link
          href="/"
          className="mt-10 inline-flex text-sm font-medium text-ink/50 hover:text-ink"
        >
          SAPIMO
        </Link>
      </article>
    </PaperScene>
  );
}

async function requestOrigin() {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

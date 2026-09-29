"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ChevronLeft, Search, Store } from "lucide-react";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import { ShopBookDetail } from "@/components/shop/shop-book-detail";
import { ShopShareButton } from "@/components/shop/shop-share-button";
import type { AuthUser } from "@/lib/auth/types";
import { normalizeSearch } from "@/lib/onboarding/authors";
import type { LiteraryPreferences } from "@/lib/onboarding";
import {
  SHOP_CHANNEL_OPTIONS,
  formatBrl,
  type ShopChannelKind,
} from "@/lib/shop/channels";
import { shopCoverSrc } from "@/lib/shop/paths";
import type { CatalogShopBook } from "@/lib/shop/types";
import { cn } from "@/lib/utils";

const PRICE_BANDS = [
  { id: "any", label: "Qualquer preço" },
  { id: "until-30", label: "Até R$ 30" },
  { id: "until-60", label: "Até R$ 60" },
  { id: "above-60", label: "Acima de R$ 60" },
] as const;

type PriceBand = (typeof PRICE_BANDS)[number]["id"];

export function CartScreen({
  books,
  user,
  preferences,
}: {
  books: CatalogShopBook[];
  user: AuthUser;
  preferences: LiteraryPreferences;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<CatalogShopBook | null>(null);
  const [query, setQuery] = useState("");
  const [authors, setAuthors] = useState<string[]>([]);
  const [channels, setChannels] = useState<ShopChannelKind[]>([]);
  const [price, setPrice] = useState<PriceBand>("any");

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!selected) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelected(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  const authorOptions = useMemo(() => {
    const names = new Set(books.map((book) => book.authorName));
    return [...names].sort((left, right) => left.localeCompare(right, "pt-BR"));
  }, [books]);
  const channelOptions = useMemo(() => {
    const present = new Set(books.flatMap((book) => book.channels.map((channel) => channel.kind)));
    return SHOP_CHANNEL_OPTIONS.filter((option) => present.has(option.kind));
  }, [books]);
  const hasPrices = books.some((book) => book.priceCents != null);
  const filtering =
    query.trim().length > 0 ||
    authors.length > 0 ||
    channels.length > 0 ||
    price !== "any";
  const visible = useMemo(
    () =>
      books.filter((book) =>
        bookMatches(book, { query, authors, channels, price }),
      ),
    [authors, books, channels, price, query],
  );

  function toggleAuthor(name: string) {
    setAuthors((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
  }

  function toggleChannel(kind: ShopChannelKind) {
    setChannels((current) =>
      current.includes(kind)
        ? current.filter((item) => item !== kind)
        : [...current, kind],
    );
  }

  function clearFilters() {
    setQuery("");
    setAuthors([]);
    setChannels([]);
    setPrice("any");
  }

  const backBar = (
    <header className="fixed top-0 right-0 left-0 z-40 flex items-center justify-between bg-white/90 pr-3 pl-2 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-lg md:hidden">
      <button
        type="button"
        onClick={() => router.back()}
        aria-label="Voltar"
        className="inline-flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-white/60"
      >
        <ChevronLeft className="size-6" strokeWidth={1.6} />
      </button>
      <ProfileEditor user={user} preferences={preferences} variant="avatar" />
    </header>
  );

  return (
    <>
      {ready ? createPortal(backBar, document.body) : null}
      <div aria-hidden className="h-[calc(4.75rem+env(safe-area-inset-top))] md:hidden" />

      <div className="px-4 pb-8 md:px-0 md:pb-0">
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-6 hidden text-sm font-medium text-ink/60 transition hover:text-ink md:inline-flex"
        >
          Voltar
        </button>
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Loja
        </p>
        <h1 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink md:text-[1.7rem]">
          Carrinho
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
          Livros anunciados pelos autores. Abra um título para ver a sinopse e
          onde comprar.
        </p>

        {books.length > 0 ? (
          <BookFilters
            query={query}
            authors={authors}
            authorOptions={authorOptions}
            channels={channels}
            channelOptions={channelOptions}
            price={price}
            hasPrices={hasPrices}
            filtering={filtering}
            onQueryChange={setQuery}
            onToggleAuthor={toggleAuthor}
            onToggleChannel={toggleChannel}
            onPriceChange={setPrice}
            onClear={clearFilters}
          />
        ) : null}

        {books.length === 0 ? (
          <div className="mt-8 flex flex-col items-start gap-3 rounded-[28px] border border-dashed border-ink/15 bg-white/40 px-5 py-8">
            <Store className="size-5 text-ink/45" strokeWidth={1.6} />
            <p className="max-w-md text-sm leading-relaxed text-ink/65">
              Nenhum livro à venda por enquanto.
            </p>
          </div>
        ) : visible.length === 0 ? (
          <p className="mt-8 max-w-md text-sm leading-relaxed text-ink/65">
            Nenhum livro com esses filtros.
          </p>
        ) : (
          <>
          <ul className="mt-8 flex max-w-lg flex-col gap-3 md:hidden">
            {visible.map((book) => (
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
                      <span className="mt-0.5 block truncate text-xs text-ink/55">
                        {book.subtitle || book.authorName}
                      </span>
                      {book.subtitle ? (
                        <span className="mt-0.5 block truncate text-xs text-ink/45">
                          {book.authorName}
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
          <ul className="mt-8 hidden grid-cols-2 gap-4 md:grid md:grid-cols-3 lg:grid-cols-4">
            {visible.map((book) => (
              <li key={book.id}>
                <DesktopBookCard book={book} onOpen={() => setSelected(book)} />
              </li>
            ))}
          </ul>
          </>
        )}
      </div>

      {selected
        ? createPortal(
            <div className="fixed inset-0 z-70">
              <ShopBookDetail
                book={selected}
                authorName={selected.authorName}
                onClose={() => setSelected(null)}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function DesktopBookCard({
  book,
  onOpen,
}: {
  book: CatalogShopBook;
  onOpen: () => void;
}) {
  return (
    <article className="group relative">
      <button type="button" onClick={onOpen} className="w-full text-left">
        <span className="relative block aspect-2/3 overflow-hidden rounded-2xl border border-white/70 bg-ink/5 shadow-sm shadow-black/5">
          {book.hasCover ? (
            <img
              src={shopCoverSrc(book.id, book.updatedAt)}
              alt=""
              className="size-full object-cover"
            />
          ) : null}
        </span>
        <span className="mt-2 block truncate text-sm font-medium text-ink">
          {book.title}
        </span>
        <span className="block truncate text-xs text-ink/55">{book.authorName}</span>
        {book.subtitle ? (
          <span className="block truncate text-xs text-ink/45">{book.subtitle}</span>
        ) : null}
        {book.priceCents != null ? (
          <span className="mt-1 block truncate text-xs text-ink/70">
            R$ {formatBrl(book.priceCents)}
          </span>
        ) : null}
      </button>
      <ShopShareButton
        book={book}
        label=""
        className="absolute top-2 right-2 size-8 border border-white/70 bg-white/90 px-0 text-ink/55 shadow-sm hover:text-ink"
      />
    </article>
  );
}

function BookFilters({
  query,
  authors,
  authorOptions,
  channels,
  channelOptions,
  price,
  hasPrices,
  filtering,
  onQueryChange,
  onToggleAuthor,
  onToggleChannel,
  onPriceChange,
  onClear,
}: {
  query: string;
  authors: string[];
  authorOptions: string[];
  channels: ShopChannelKind[];
  channelOptions: { kind: ShopChannelKind; label: string }[];
  price: PriceBand;
  hasPrices: boolean;
  filtering: boolean;
  onQueryChange: (value: string) => void;
  onToggleAuthor: (name: string) => void;
  onToggleChannel: (kind: ShopChannelKind) => void;
  onPriceChange: (value: PriceBand) => void;
  onClear: () => void;
}) {
  return (
    <div className="mt-6 flex max-w-lg flex-col gap-5 md:mt-8 md:max-w-none">
      <div className="relative md:max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/55" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Título, autor ou ISBN"
          autoComplete="off"
          aria-label="Buscar livros"
          className="w-full rounded-2xl border border-white/50 bg-white/70 py-3 pr-4 pl-11 text-sm text-ink shadow-sm shadow-black/5 outline-none backdrop-blur-md placeholder:text-ink/40 focus:border-ink/25 focus:ring-1 focus:ring-ink/15"
        />
      </div>

      {authorOptions.length > 1 ? (
        <FilterGroup label="Autor">
          {authorOptions.map((name) => (
            <FilterChip
              key={name}
              label={name}
              pressed={authors.includes(name)}
              onClick={() => onToggleAuthor(name)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {channelOptions.length > 0 ? (
        <FilterGroup label="Onde comprar">
          {channelOptions.map((option) => (
            <FilterChip
              key={option.kind}
              label={option.label}
              pressed={channels.includes(option.kind)}
              onClick={() => onToggleChannel(option.kind)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {hasPrices ? (
        <FilterGroup label="Preço">
          {PRICE_BANDS.map((band) => (
            <FilterChip
              key={band.id}
              label={band.label}
              pressed={price === band.id}
              onClick={() => onPriceChange(band.id)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {filtering ? (
        <button
          type="button"
          onClick={onClear}
          className="self-start text-sm font-medium text-ink/55 transition hover:text-ink"
        >
          Limpar filtros
        </button>
      ) : null}
    </div>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
        {label}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function FilterChip({
  label,
  pressed,
  onClick,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "max-w-full truncate rounded-full px-3 py-1.5 text-xs font-medium transition",
        pressed
          ? "bg-white text-ink shadow-sm ring-1 ring-ink/15"
          : "bg-white/45 text-ink/55 hover:text-ink/80",
      )}
    >
      {label}
    </button>
  );
}

function bookMatches(
  book: CatalogShopBook,
  filters: {
    query: string;
    authors: string[];
    channels: ShopChannelKind[];
    price: PriceBand;
  },
) {
  const needle = normalizeSearch(filters.query);
  if (needle) {
    const haystack = normalizeSearch(
      [book.title, book.subtitle, book.authorName, book.isbn, plainSynopsis(book.synopsis)].join(
        " ",
      ),
    );
    if (!haystack.includes(needle)) return false;
  }

  if (filters.authors.length > 0 && !filters.authors.includes(book.authorName)) {
    return false;
  }

  if (
    filters.channels.length > 0 &&
    !book.channels.some((channel) => filters.channels.includes(channel.kind))
  ) {
    return false;
  }

  if (filters.price !== "any") {
    if (book.priceCents == null) return false;
    const reais = book.priceCents / 100;
    if (filters.price === "until-30" && reais > 30) return false;
    if (filters.price === "until-60" && reais > 60) return false;
    if (filters.price === "above-60" && reais <= 60) return false;
  }

  return true;
}

function plainSynopsis(value: string) {
  return value.replace(/<[^>]*>/g, " ");
}

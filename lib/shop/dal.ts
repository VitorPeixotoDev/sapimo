import { and, asc, desc, eq } from "drizzle-orm";
import {
  SITE_IMAGE_MIME_JPEG,
  SITE_IMAGE_MIME_WEBP,
  SITE_IMAGE_PRESETS,
} from "@/lib/author-site/site-image";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import { getSubscriberAuthors, SUBSCRIBER_AUTHOR_DENIED } from "@/lib/subscription/author-access";
import {
  isShopChannelKind,
  normalizeWhatsapp,
  parseBrlToCents,
  parseSaleUrl,
  shopChannelOption,
} from "@/lib/shop/channels";
import { sanitizeSynopsisHtml } from "@/lib/shop/synopsis";
import type {
  CatalogShopBook,
  ShopBook,
  ShopBookInput,
  ShopChannel,
  ShopSaveResult,
} from "@/lib/shop/types";
import { db } from "@/src/db";
import {
  authorShopBooks,
  authorShopChannels,
  authorShopCovers,
  users,
} from "@/src/db/schema";

const BOOK_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BOOKS = 40;
const MAX_TITLE = 160;
const MAX_SUBTITLE = 180;
const COVER_DATA_URL_MAX = 400_000;

type PreparedBook = {
  title: string;
  subtitle: string | null;
  synopsis: string;
  pageCount: number | null;
  isbn: string | null;
  priceCents: number | null;
  channels: {
    kind: ShopChannel["kind"];
    url: string | null;
    whatsapp: string | null;
    priceCents: number | null;
    position: number;
  }[];
};

export async function listOwnedShopBooks(): Promise<ShopBook[]> {
  const { userId } = await requireAuthorWorkspace();
  return loadShopBooks(userId);
}

export async function listPublicShopBooks(authorId: string): Promise<ShopBook[]> {
  if (!BOOK_ID_RE.test(authorId)) return [];
  return loadShopBooks(authorId);
}

export async function listCatalogShopBooks(): Promise<CatalogShopBook[]> {
  const rows = await db
    .select({
      id: authorShopBooks.id,
      title: authorShopBooks.title,
      subtitle: authorShopBooks.subtitle,
      synopsis: authorShopBooks.synopsis,
      pageCount: authorShopBooks.pageCount,
      isbn: authorShopBooks.isbn,
      priceCents: authorShopBooks.priceCents,
      hasCover: authorShopBooks.hasCover,
      updatedAt: authorShopBooks.updatedAt,
      authorId: authorShopBooks.userId,
      authorName: users.name,
      channelKind: authorShopChannels.kind,
      channelUrl: authorShopChannels.url,
      channelWhatsapp: authorShopChannels.whatsapp,
      channelPriceCents: authorShopChannels.priceCents,
    })
    .from(authorShopBooks)
    .innerJoin(users, eq(users.id, authorShopBooks.userId))
    .leftJoin(authorShopChannels, eq(authorShopChannels.bookId, authorShopBooks.id))
    .orderBy(
      desc(authorShopBooks.updatedAt),
      asc(authorShopBooks.id),
      asc(authorShopChannels.position),
    );

  return groupCatalogBooks(rows);
}

export async function getPublicShopBook(bookId: string) {
  if (!BOOK_ID_RE.test(bookId)) return null;
  const rows = await db
    .select({
      id: authorShopBooks.id,
      title: authorShopBooks.title,
      subtitle: authorShopBooks.subtitle,
      synopsis: authorShopBooks.synopsis,
      pageCount: authorShopBooks.pageCount,
      isbn: authorShopBooks.isbn,
      priceCents: authorShopBooks.priceCents,
      hasCover: authorShopBooks.hasCover,
      updatedAt: authorShopBooks.updatedAt,
      authorName: users.name,
      authorId: authorShopBooks.userId,
      channelKind: authorShopChannels.kind,
      channelUrl: authorShopChannels.url,
      channelWhatsapp: authorShopChannels.whatsapp,
      channelPriceCents: authorShopChannels.priceCents,
    })
    .from(authorShopBooks)
    .innerJoin(users, eq(users.id, authorShopBooks.userId))
    .leftJoin(authorShopChannels, eq(authorShopChannels.bookId, authorShopBooks.id))
    .where(eq(authorShopBooks.id, bookId))
    .orderBy(asc(authorShopChannels.position));
  const [book] = groupCatalogBooks(rows);
  if (!book) return null;
  return {
    id: book.id,
    title: book.title,
    subtitle: book.subtitle,
    synopsis: book.synopsis,
    pageCount: book.pageCount,
    isbn: book.isbn,
    priceCents: book.priceCents,
    hasCover: book.hasCover,
    updatedAt: book.updatedAt,
    channels: book.channels,
    authorName: book.authorName,
  };
}

export async function getPublicShopCover(bookId: string) {
  if (!BOOK_ID_RE.test(bookId)) return null;
  const [row] = await db
    .select({
      bytes: authorShopCovers.bytes,
      mime: authorShopCovers.mime,
      updatedAt: authorShopCovers.updatedAt,
    })
    .from(authorShopCovers)
    .innerJoin(authorShopBooks, eq(authorShopCovers.bookId, authorShopBooks.id))
    .where(eq(authorShopCovers.bookId, bookId))
    .limit(1);
  return row ?? null;
}

async function loadShopBooks(userId: string): Promise<ShopBook[]> {
  const rows = await db
    .select({
      id: authorShopBooks.id,
      title: authorShopBooks.title,
      subtitle: authorShopBooks.subtitle,
      synopsis: authorShopBooks.synopsis,
      pageCount: authorShopBooks.pageCount,
      isbn: authorShopBooks.isbn,
      priceCents: authorShopBooks.priceCents,
      hasCover: authorShopBooks.hasCover,
      updatedAt: authorShopBooks.updatedAt,
      channelKind: authorShopChannels.kind,
      channelUrl: authorShopChannels.url,
      channelWhatsapp: authorShopChannels.whatsapp,
      channelPriceCents: authorShopChannels.priceCents,
    })
    .from(authorShopBooks)
    .leftJoin(authorShopChannels, eq(authorShopChannels.bookId, authorShopBooks.id))
    .where(eq(authorShopBooks.userId, userId))
    .orderBy(
      desc(authorShopBooks.updatedAt),
      asc(authorShopBooks.id),
      asc(authorShopChannels.position),
    );

  return groupShopBooks(rows);
}

export async function saveOwnedShopBook(
  input: ShopBookInput,
): Promise<ShopSaveResult> {
  const prepared = prepareBook(input);
  if (!prepared.ok) return prepared;

  const { userId } = await requireAuthorWorkspace();
  if (!(await getSubscriberAuthors(userId))) {
    return { ok: false, error: SUBSCRIBER_AUTHOR_DENIED };
  }
  const now = new Date();
  const bookId = input.id?.trim();

  if (bookId) {
    if (!BOOK_ID_RE.test(bookId)) {
      return { ok: false, error: "Não foi possível salvar este livro." };
    }

    const [updated] = await db
      .update(authorShopBooks)
      .set({
        title: prepared.title,
        subtitle: prepared.subtitle,
        synopsis: prepared.synopsis,
        pageCount: prepared.pageCount,
        isbn: prepared.isbn,
        priceCents: prepared.priceCents,
        updatedAt: now,
      })
      .where(and(eq(authorShopBooks.id, bookId), eq(authorShopBooks.userId, userId)))
      .returning({ id: authorShopBooks.id });

    if (!updated) {
      return { ok: false, error: "Não foi possível salvar este livro." };
    }

    await replaceChannels(updated.id, prepared.channels);
    const coverResult = await applyCover(updated.id, input.cover, false);
    if (!coverResult.ok) return coverResult;
    const book = await readOwnedBook(updated.id, userId);
    if (!book) return { ok: false, error: "Não foi possível salvar este livro." };
    return { ok: true, book };
  }

  const existing = await db
    .select({ id: authorShopBooks.id })
    .from(authorShopBooks)
    .where(eq(authorShopBooks.userId, userId));
  if (existing.length >= MAX_BOOKS) {
    return { ok: false, error: "A loja chegou ao limite de livros." };
  }

  const [created] = await db
    .insert(authorShopBooks)
    .values({
      userId,
      title: prepared.title,
      subtitle: prepared.subtitle,
      synopsis: prepared.synopsis,
      pageCount: prepared.pageCount,
      isbn: prepared.isbn,
      priceCents: prepared.priceCents,
      hasCover: false,
      updatedAt: now,
    })
    .returning({ id: authorShopBooks.id });

  if (!created) {
    return { ok: false, error: "Não foi possível salvar este livro." };
  }

  try {
    await replaceChannels(created.id, prepared.channels);
    const coverResult = await applyCover(created.id, input.cover, true);
    if (!coverResult.ok) {
      await db.delete(authorShopBooks).where(eq(authorShopBooks.id, created.id));
      return coverResult;
    }
  } catch {
    await db.delete(authorShopBooks).where(eq(authorShopBooks.id, created.id));
    return { ok: false, error: "Não foi possível salvar este livro." };
  }

  const book = await readOwnedBook(created.id, userId);
  if (!book) return { ok: false, error: "Não foi possível salvar este livro." };
  return { ok: true, book };
}

export async function deleteOwnedShopBook(bookId: string) {
  if (!BOOK_ID_RE.test(bookId)) return false;
  const { userId } = await requireAuthorWorkspace();
  if (!(await getSubscriberAuthors(userId))) return false;
  const [deleted] = await db
    .delete(authorShopBooks)
    .where(and(eq(authorShopBooks.id, bookId), eq(authorShopBooks.userId, userId)))
    .returning({ id: authorShopBooks.id });
  return Boolean(deleted);
}

function prepareBook(
  input: ShopBookInput,
): ({ ok: true } & PreparedBook) | { ok: false; error: string } {
  const title = input.title.trim().replace(/\s+/g, " ");
  if (!title) return { ok: false, error: "Dê um título ao livro." };
  if (title.length > MAX_TITLE) {
    return { ok: false, error: "O título passou do limite." };
  }

  const subtitle = input.subtitle.trim().replace(/\s+/g, " ");
  if (subtitle.length > MAX_SUBTITLE) {
    return { ok: false, error: "O subtítulo passou do limite." };
  }

  const synopsis = sanitizeSynopsisHtml(input.synopsis);
  if (synopsis === null) {
    return { ok: false, error: "A sinopse passou do limite de texto." };
  }

  const pages = preparePages(input.pages);
  if (!pages.ok) return pages;
  const isbn = prepareIsbn(input.isbn);
  if (!isbn.ok) return isbn;
  const price = preparePrice(input.price);
  if (!price.ok) return price;

  const channels = prepareChannels(input.channels);
  if (!channels.ok) return channels;

  return {
    ok: true,
    title,
    subtitle: subtitle || null,
    synopsis,
    pageCount: pages.pageCount,
    isbn: isbn.isbn,
    priceCents: price.priceCents,
    channels: channels.channels,
  };
}

function preparePages(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return { ok: true as const, pageCount: null };
  if (!/^\d{1,5}$/.test(trimmed) || Number(trimmed) < 1) {
    return {
      ok: false as const,
      error: "O número de páginas precisa ser um inteiro maior que zero.",
    };
  }
  return { ok: true as const, pageCount: Number(trimmed) };
}

function preparePrice(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return { ok: true as const, priceCents: null };
  const priceCents = parseBrlToCents(trimmed);
  if (priceCents == null) {
    return {
      ok: false as const,
      error: "Informe o valor do livro, como 49,90.",
    };
  }
  return { ok: true as const, priceCents };
}

function prepareIsbn(value: string) {
  const trimmed = value.trim().replace(/\s+/g, "");
  if (!trimmed) return { ok: true as const, isbn: null };
  const compact = trimmed.replace(/-/g, "");
  if (!/^(?:\d{9}[\dXx]|\d{13})$/.test(compact)) {
    return { ok: false as const, error: "O ISBN precisa ter 10 ou 13 dígitos." };
  }
  return { ok: true as const, isbn: trimmed.slice(0, 17) };
}

function prepareChannels(channels: ShopBookInput["channels"]) {
  const seen = new Set<string>();
  const prepared: PreparedBook["channels"] = [];

  for (const [position, channel] of channels.entries()) {
    if (!isShopChannelKind(channel.kind)) {
      return { ok: false as const, error: "Escolha um canal de venda válido." };
    }
    if (seen.has(channel.kind)) {
      return { ok: false as const, error: "Cada canal só pode aparecer uma vez." };
    }
    seen.add(channel.kind);

    if (channel.kind === "autografado") {
      const whatsapp = normalizeWhatsapp(channel.whatsapp);
      const priceCents = parseBrlToCents(channel.price);
      if (!whatsapp) {
        return { ok: false as const, error: "Informe o WhatsApp com DDD." };
      }
      if (priceCents == null) {
        return {
          ok: false as const,
          error: "Informe o valor do exemplar autografado com o frete.",
        };
      }
      prepared.push({
        kind: channel.kind,
        url: null,
        whatsapp,
        priceCents,
        position,
      });
      continue;
    }

    const url = parseSaleUrl(channel.url);
    if (!url) {
      return {
        ok: false as const,
        error: `Cole uma URL válida para ${shopChannelOption(channel.kind).label}.`,
      };
    }
    prepared.push({
      kind: channel.kind,
      url,
      whatsapp: null,
      priceCents: null,
      position,
    });
  }

  return { ok: true as const, channels: prepared };
}

async function replaceChannels(
  bookId: string,
  channels: PreparedBook["channels"],
) {
  await db.delete(authorShopChannels).where(eq(authorShopChannels.bookId, bookId));
  if (channels.length === 0) return;
  await db.insert(authorShopChannels).values(
    channels.map((channel) => ({
      bookId,
      kind: channel.kind,
      url: channel.url,
      whatsapp: channel.whatsapp,
      priceCents: channel.priceCents,
      position: channel.position,
    })),
  );
}

async function applyCover(
  bookId: string,
  cover: ShopBookInput["cover"],
  isNew: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (cover.type === "keep") return { ok: true };
  if (cover.type === "remove") {
    if (!isNew) {
      await db.delete(authorShopCovers).where(eq(authorShopCovers.bookId, bookId));
      await db
        .update(authorShopBooks)
        .set({ hasCover: false, updatedAt: new Date() })
        .where(eq(authorShopBooks.id, bookId));
    }
    return { ok: true };
  }
  return saveCover(bookId, cover.dataUrl);
}

async function saveCover(
  bookId: string,
  dataUrl: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (
    !dataUrl.startsWith("data:image/") ||
    dataUrl.startsWith("data:image/svg") ||
    dataUrl.length > COVER_DATA_URL_MAX
  ) {
    return { ok: false, error: "Escolha uma imagem menor para a capa." };
  }

  const { optimizeRasterImageDataUrl, rasterDataUrlBytes } = await import(
    "@/lib/author-site/optimize-site-images"
  );
  const optimized = await optimizeRasterImageDataUrl(dataUrl, "cover");
  const parsed = rasterDataUrlBytes(optimized);
  if (
    !parsed ||
    (parsed.mime !== SITE_IMAGE_MIME_WEBP && parsed.mime !== SITE_IMAGE_MIME_JPEG) ||
    parsed.bytes.byteLength > SITE_IMAGE_PRESETS.cover.maxBytes
  ) {
    return { ok: false, error: "Não foi possível otimizar a capa." };
  }

  const now = new Date();
  await db
    .insert(authorShopCovers)
    .values({
      bookId,
      bytes: parsed.bytes,
      mime: parsed.mime,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: authorShopCovers.bookId,
      set: {
        bytes: parsed.bytes,
        mime: parsed.mime,
        updatedAt: now,
      },
    });
  await db
    .update(authorShopBooks)
    .set({ hasCover: true, updatedAt: now })
    .where(eq(authorShopBooks.id, bookId));

  return { ok: true };
}

async function readOwnedBook(bookId: string, userId: string): Promise<ShopBook | null> {
  const [row] = await db
    .select({
      id: authorShopBooks.id,
      title: authorShopBooks.title,
      subtitle: authorShopBooks.subtitle,
      synopsis: authorShopBooks.synopsis,
      pageCount: authorShopBooks.pageCount,
      isbn: authorShopBooks.isbn,
      priceCents: authorShopBooks.priceCents,
      hasCover: authorShopBooks.hasCover,
      updatedAt: authorShopBooks.updatedAt,
    })
    .from(authorShopBooks)
    .where(and(eq(authorShopBooks.id, bookId), eq(authorShopBooks.userId, userId)))
    .limit(1);
  if (!row) return null;

  const channels = await db
    .select({
      kind: authorShopChannels.kind,
      url: authorShopChannels.url,
      whatsapp: authorShopChannels.whatsapp,
      priceCents: authorShopChannels.priceCents,
      position: authorShopChannels.position,
    })
    .from(authorShopChannels)
    .where(eq(authorShopChannels.bookId, bookId))
    .orderBy(asc(authorShopChannels.position));

  return toBook(
    row,
    channels.flatMap((channel) => {
      const mapped = toChannel(channel);
      return mapped ? [mapped] : [];
    }),
  );
}

type ShopBookRow = {
  id: string;
  title: string;
  subtitle: string | null;
  synopsis: string;
  pageCount: number | null;
  isbn: string | null;
  priceCents: number | null;
  hasCover: boolean;
  updatedAt: Date;
  channelKind: ShopChannel["kind"] | null;
  channelUrl: string | null;
  channelWhatsapp: string | null;
  channelPriceCents: number | null;
};

function groupShopBooks(rows: ShopBookRow[]): ShopBook[] {
  const books: ShopBook[] = [];
  const index = new Map<string, ShopBook>();

  for (const row of rows) {
    let book = index.get(row.id);
    if (!book) {
      book = toBook(row, []);
      index.set(row.id, book);
      books.push(book);
    }
    appendChannel(book.channels, row);
  }

  return books;
}

function groupCatalogBooks(
  rows: (ShopBookRow & { authorId: string; authorName: string | null })[],
): CatalogShopBook[] {
  const books: CatalogShopBook[] = [];
  const index = new Map<string, CatalogShopBook>();

  for (const row of rows) {
    let book = index.get(row.id);
    if (!book) {
      book = {
        ...toBook(row, []),
        authorId: row.authorId,
        authorName: row.authorName?.trim() || "Autor",
      };
      index.set(row.id, book);
      books.push(book);
    }
    appendChannel(book.channels, row);
  }

  return books;
}

function appendChannel(channels: ShopChannel[], row: ShopBookRow) {
  if (!row.channelKind) return;
  const mapped = toChannel({
    kind: row.channelKind,
    url: row.channelUrl,
    whatsapp: row.channelWhatsapp,
    priceCents: row.channelPriceCents,
  });
  if (mapped) channels.push(mapped);
}

function toBook(
  row: {
    id: string;
    title: string;
    subtitle: string | null;
    synopsis: string;
    pageCount: number | null;
    isbn: string | null;
    priceCents: number | null;
    hasCover: boolean;
    updatedAt: Date;
  },
  channels: ShopChannel[],
): ShopBook {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? "",
    synopsis: row.synopsis,
    pageCount: row.pageCount,
    isbn: row.isbn ?? "",
    priceCents: row.priceCents,
    hasCover: row.hasCover,
    updatedAt: row.updatedAt.toISOString(),
    channels,
  };
}

function toChannel(row: {
  kind: ShopChannel["kind"];
  url: string | null;
  whatsapp: string | null;
  priceCents: number | null;
}): ShopChannel | null {
  if (row.kind === "autografado") {
    if (!row.whatsapp || row.priceCents == null) return null;
    return {
      kind: "autografado",
      whatsapp: row.whatsapp,
      priceCents: row.priceCents,
    };
  }
  if (!row.url) return null;
  return { kind: row.kind, url: row.url };
}

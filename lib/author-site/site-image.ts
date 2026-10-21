import type { AuthorPageData } from "@/lib/author-site/page-data";

export const SITE_IMAGE_MIME_WEBP = "image/webp";
export const SITE_IMAGE_MIME_JPEG = "image/jpeg";
export const SITE_IMAGE_MAX_INPUT_BYTES = 12 * 1024 * 1024;

export type SiteImagePreset = "photo" | "cover" | "thumb" | "signature";

export type SiteImagePresetConfig = {
  maxEdge: number;
  minEdge: number;
  maxBytes: number;
  qualities: readonly number[];
};

export const SITE_IMAGE_PRESETS: Record<SiteImagePreset, SiteImagePresetConfig> =
  {
    photo: { maxEdge: 1440, minEdge: 800, maxBytes: 96_000, qualities: [82, 76, 70] },
    cover: { maxEdge: 900, minEdge: 560, maxBytes: 48_000, qualities: [82, 76, 70] },
    thumb: { maxEdge: 480, minEdge: 240, maxBytes: 20_000, qualities: [80, 74, 68] },
    signature: { maxEdge: 480, minEdge: 160, maxBytes: 16_000, qualities: [84, 76, 70] },
  };

export function isRasterDataImageUrl(value: string) {
  return (
    value.startsWith("data:image/") &&
    !value.startsWith("data:image/svg+xml")
  );
}

export function isWebpDataUrl(value: string) {
  return value.startsWith("data:image/webp");
}

export function dataUrlByteLength(url: string) {
  const comma = url.indexOf(",");
  if (comma < 0) return 0;
  const payload = url.slice(comma + 1);
  if (url.slice(0, comma).includes(";base64")) {
    const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
    return Math.max(0, Math.floor((payload.length * 3) / 4) - padding);
  }
  try {
    return new TextEncoder().encode(decodeURIComponent(payload)).byteLength;
  } catch {
    return payload.length;
  }
}

export async function mapAuthorPageImages(
  data: AuthorPageData,
  map: (url: string, preset: SiteImagePreset) => Promise<string>,
): Promise<AuthorPageData> {
  const [
    authorImage,
    bookCover,
    videoThumbnail,
    signatureImage,
    coverImage,
    aboutImage,
    aboutAuthorImage,
    sideImage,
    instagramImages,
    books,
    booksGrid,
    shopBooks,
    pressImages,
  ] = await Promise.all([
    map(data.hero.authorImage, "photo"),
    map(data.hero.bookCover, "cover"),
    map(data.media.videoThumbnail, "photo"),
    map(data.highlightBlock.signatureImage, "signature"),
    map(data.featuredBook.coverImage, "cover"),
    map(data.about.image, "photo"),
    map(data.about.authorImage, "photo"),
    map(data.articleSection.sideImage, "cover"),
    Promise.all(
      data.footerWidgets.instagramImages.map((url) => map(url, "thumb")),
    ),
    Promise.all(
      data.books.map(async (book) => ({
        ...book,
        cover: await map(book.cover, "cover"),
      })),
    ),
    Promise.all(
      data.booksGrid.map(async (book) => ({
        ...book,
        cover: await map(book.cover, "cover"),
      })),
    ),
    Promise.all(
      data.booksSection.books.map(async (book) => ({
        ...book,
        cover: await map(book.cover, "cover"),
      })),
    ),
    Promise.all(
      (data.press.items ?? []).map(async (item) => ({
        ...item,
        image: await map(item.image, "cover"),
      })),
    ),
  ]);

  return {
    ...data,
    hero: { ...data.hero, authorImage, bookCover },
    media: { ...data.media, videoThumbnail },
    highlightBlock: { ...data.highlightBlock, signatureImage },
    featuredBook: { ...data.featuredBook, coverImage },
    about: { ...data.about, image: aboutImage, authorImage: aboutAuthorImage },
    articleSection: { ...data.articleSection, sideImage },
    footerWidgets: { ...data.footerWidgets, instagramImages },
    books,
    booksGrid,
    booksSection: { ...data.booksSection, books: shopBooks },
    press: { ...data.press, items: pressImages },
  };
}

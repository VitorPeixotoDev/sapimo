import {
  AUTHOR_SITE_SECTION_IDS,
  AUTHOR_SITE_THEMES,
  createDefaultAuthorPage,
  isAuthorSiteTemplateId,
  isAuthorSiteTextColorId,
  isAuthorSiteThemeId,
  type AuthorPageData,
  type AuthorSiteBook,
  type AuthorSiteGridBook,
  type AuthorSiteSections,
  type AuthorSiteShopBook,
  type AuthorSiteStat,
} from "@/lib/author-site/page-data";
import {
  isAuthorSitePressKind,
  type AuthorSitePressItem,
} from "@/lib/author-site/press";
import { hydrateAuthorSiteLinks } from "@/lib/author-site/site-links";

export function parseAuthorPageData(value: unknown): AuthorPageData | null {
  if (!value || typeof value !== "object") return null;
  const templateId = String(
    (value as { templateId?: unknown }).templateId ?? "",
  );
  if (!isAuthorSiteTemplateId(templateId)) return null;
  return hydrateAuthorPageData(
    value,
    createDefaultAuthorPage("Autor", null, templateId),
  );
}

export function hydrateAuthorPageData(
  value: unknown,
  fallback: AuthorPageData,
): AuthorPageData {
  if (!value || typeof value !== "object") return fallback;
  const data = value as Partial<AuthorPageData> & {
    header?: Partial<AuthorPageData["header"]> & {
      name?: string;
      subtitle?: string;
    };
    hero?: Partial<AuthorPageData["hero"]> & {
      coverUrl?: string;
      title?: string;
      link?: string;
    };
    about?: Partial<AuthorPageData["about"]> & {
      photoUrl?: string;
      biography?: string;
    };
  };
  const themeId =
    data.theme && typeof data.theme === "object" && "id" in data.theme
      ? String(data.theme.id)
      : "";
  const templateId = String(data.templateId ?? fallback.templateId);

  return {
    templateId: isAuthorSiteTemplateId(templateId)
      ? templateId
      : fallback.templateId,
    theme: isAuthorSiteThemeId(themeId)
      ? AUTHOR_SITE_THEMES[themeId]
      : fallback.theme,
    textColorId: isAuthorSiteTextColorId(String(data.textColorId ?? ""))
      ? (data.textColorId as AuthorPageData["textColorId"])
      : fallback.textColorId,
    sections: hydrateSections(data.sections, fallback.sections),
    links: hydrateAuthorSiteLinks(
      data.links,
      data.hero?.socialLinks,
      fallback.links,
    ),
    navbar: {
      brand: stringField(data.navbar?.brand, fallback.navbar.brand),
      links: stringList(data.navbar?.links, fallback.navbar.links),
    },
    header: {
      tagline: stringField(
        data.header?.tagline ?? data.header?.subtitle,
        fallback.header.tagline,
      ),
      authorName: stringField(
        data.header?.authorName ?? data.header?.name,
        fallback.header.authorName,
      ),
      navLinks: stringList(
        data.header?.navLinks ?? data.navbar?.links,
        fallback.header.navLinks,
      ),
    },
    hero: {
      name: stringField(data.hero?.name, fallback.hero.name),
      roles: stringField(data.hero?.roles, fallback.hero.roles),
      title: stringField(data.hero?.title, fallback.hero.title),
      bio: stringField(data.hero?.bio, fallback.hero.bio),
      greeting: stringField(data.hero?.greeting, fallback.hero.greeting),
      text: stringField(data.hero?.text ?? data.hero?.bio, fallback.hero.text),
      buttonText: stringField(data.hero?.buttonText, fallback.hero.buttonText),
      authorImage: stringField(data.hero?.authorImage, fallback.hero.authorImage),
      socialLinks: stringList(data.hero?.socialLinks, fallback.hero.socialLinks),
      bookCover: stringField(
        data.hero?.bookCover ?? data.hero?.coverUrl,
        fallback.hero.bookCover,
      ),
      bookTitle: stringField(data.hero?.bookTitle, fallback.hero.bookTitle),
      accolade: stringField(data.hero?.accolade, fallback.hero.accolade),
      status: stringField(data.hero?.status, fallback.hero.status),
      buyLink: stringField(
        data.hero?.buyLink ?? data.hero?.link,
        fallback.hero.buyLink,
      ),
    },
    media: {
      title: stringField(data.media?.title, fallback.media.title),
      subtitle: stringField(data.media?.subtitle, fallback.media.subtitle),
      videoThumbnail: stringField(
        data.media?.videoThumbnail,
        fallback.media.videoThumbnail,
      ),
    },
    newsletter: {
      title: stringField(data.newsletter?.title, fallback.newsletter.title),
      placeholder: stringField(
        data.newsletter?.placeholder,
        fallback.newsletter.placeholder,
      ),
      buttonText: stringField(
        data.newsletter?.buttonText,
        fallback.newsletter.buttonText,
      ),
    },
    footerWidgets: {
      merchText: stringField(
        data.footerWidgets?.merchText,
        fallback.footerWidgets.merchText,
      ),
      instagramImages: stringList(
        data.footerWidgets?.instagramImages,
        fallback.footerWidgets.instagramImages,
      ),
      quote: stringField(data.footerWidgets?.quote, fallback.footerWidgets.quote),
    },
    highlightBlock: {
      statNumber: stringField(
        data.highlightBlock?.statNumber,
        fallback.highlightBlock.statNumber,
      ),
      statText: stringField(
        data.highlightBlock?.statText,
        fallback.highlightBlock.statText,
      ),
      quote: stringField(
        data.highlightBlock?.quote,
        fallback.highlightBlock.quote,
      ),
      signature: stringField(
        data.highlightBlock?.signature,
        fallback.highlightBlock.signature,
      ),
      signatureImage: stringField(
        data.highlightBlock?.signatureImage,
        fallback.highlightBlock.signatureImage,
      ),
    },
    featuredBook: {
      coverImage: stringField(
        data.featuredBook?.coverImage,
        fallback.featuredBook.coverImage,
      ),
      title: stringField(data.featuredBook?.title, fallback.featuredBook.title),
      author: stringField(
        data.featuredBook?.author,
        fallback.featuredBook.author,
      ),
      subtitle: stringField(
        data.featuredBook?.subtitle,
        fallback.featuredBook.subtitle,
      ),
      description: stringField(
        data.featuredBook?.description,
        fallback.featuredBook.description,
      ),
      primaryButton: stringField(
        data.featuredBook?.primaryButton,
        fallback.featuredBook.primaryButton,
      ),
      secondaryButton: stringField(
        data.featuredBook?.secondaryButton,
        fallback.featuredBook.secondaryButton,
      ),
      link: stringField(data.featuredBook?.link, fallback.featuredBook.link),
    },
    about: {
      image: stringField(
        data.about?.image ?? data.about?.photoUrl,
        fallback.about.image,
      ),
      authorImage: stringField(
        data.about?.authorImage ?? data.about?.image ?? data.about?.photoUrl,
        fallback.about.authorImage,
      ),
      tagline: stringField(data.about?.tagline, fallback.about.tagline),
      title: stringField(data.about?.title, fallback.about.title),
      text: stringField(
        data.about?.text ?? data.about?.biography,
        fallback.about.text,
      ),
      stats: hydrateStats(data.about?.stats, fallback.about.stats),
      buttonText: stringField(data.about?.buttonText, fallback.about.buttonText),
    },
    books: hydrateBooks(data.books, fallback.books),
    booksGrid: hydrateGridBooks(data.booksGrid, fallback.booksGrid),
    booksSection: {
      tagline: stringField(
        data.booksSection?.tagline,
        fallback.booksSection.tagline,
      ),
      title: stringField(data.booksSection?.title, fallback.booksSection.title),
      viewAllText: stringField(
        data.booksSection?.viewAllText,
        fallback.booksSection.viewAllText,
      ),
      books: hydrateShopBooks(
        data.booksSection?.books,
        fallback.booksSection.books,
      ),
    },
    articleSection: {
      title: stringField(
        data.articleSection?.title,
        fallback.articleSection.title,
      ),
      text: stringField(data.articleSection?.text, fallback.articleSection.text),
      quote: stringField(
        data.articleSection?.quote,
        fallback.articleSection.quote,
      ),
      sideImage: stringField(
        data.articleSection?.sideImage,
        fallback.articleSection.sideImage,
      ),
    },
    press: {
      quote: stringField(data.press?.quote, fallback.press.quote),
      author: stringField(data.press?.author, fallback.press.author),
      vehicle: stringField(data.press?.vehicle, fallback.press.vehicle),
      items: hydratePressItems(data.press?.items),
    },
  };
}

function hydrateBooks(
  value: unknown,
  fallback: AuthorSiteBook[],
): AuthorSiteBook[] {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const books = value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const book = item as Partial<AuthorSiteBook>;
      return {
        cover: stringField(book.cover, ""),
        title: stringField(book.title, "Livro"),
        link: stringField(book.link, ""),
      };
    })
    .filter((item): item is AuthorSiteBook => item !== null);
  return books.length > 0 ? books : fallback;
}

function hydrateGridBooks(
  value: unknown,
  fallback: AuthorSiteGridBook[],
): AuthorSiteGridBook[] {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const books = value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const book = item as Partial<AuthorSiteGridBook> & { blurb?: string };
      return {
        cover: stringField(book.cover, ""),
        alt: stringField(book.alt ?? book.title, "Livro"),
        title: stringField(book.title ?? book.alt, "Livro"),
        blurb: stringField(
          book.blurb,
          "Uma sinopse breve. Clique para editar e apresentar esta obra ao leitor.",
        ),
        link: stringField(book.link, ""),
      };
    })
    .filter((item): item is AuthorSiteGridBook => item !== null);
  return books.length > 0 ? books : fallback;
}

function hydrateShopBooks(
  value: unknown,
  fallback: AuthorSiteShopBook[],
): AuthorSiteShopBook[] {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const books = value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const book = item as Partial<AuthorSiteShopBook>;
      return {
        cover: stringField(book.cover, ""),
        title: stringField(book.title, "Livro"),
        price: stringField(book.price, ""),
        link: stringField(book.link, ""),
      };
    })
    .filter((item): item is AuthorSiteShopBook => item !== null);
  return books.length > 0 ? books : fallback;
}

function hydrateStats(
  value: unknown,
  fallback: AuthorSiteStat[],
): AuthorSiteStat[] {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const stats = value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const stat = item as Partial<AuthorSiteStat>;
      return {
        value: stringField(stat.value, "0"),
        label: stringField(stat.label, ""),
      };
    })
    .filter((item): item is AuthorSiteStat => item !== null);
  return stats.length > 0 ? stats : fallback;
}

function hydrateSections(
  value: unknown,
  fallback: AuthorSiteSections,
): AuthorSiteSections {
  const next = { ...fallback };
  if (!value || typeof value !== "object") return next;
  const record = value as Record<string, unknown>;
  for (const id of AUTHOR_SITE_SECTION_IDS) {
    if (typeof record[id] === "boolean") next[id] = record[id];
  }
  return next;
}

function stringList(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) return fallback;
  const items = value.filter((item): item is string => typeof item === "string");
  return items.length > 0 ? items : fallback;
}

function hydratePressItems(value: unknown): AuthorSitePressItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Partial<AuthorSitePressItem>;
    const rawKind = String(item.kind ?? "");
    const kind = isAuthorSitePressKind(rawKind) ? rawKind : "materia";
    return [
      {
        id: typeof item.id === "string" && item.id.trim() ? item.id : `press-${index}`,
        kind,
        title: stringField(item.title, ""),
        source: stringField(item.source, ""),
        href: stringField(item.href, ""),
        image: stringField(item.image, ""),
        text: stringField(item.text, ""),
      },
    ];
  });
}

function stringField(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

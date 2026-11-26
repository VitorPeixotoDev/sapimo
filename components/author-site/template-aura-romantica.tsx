"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  BookAnchor,
  ImageSlot,
  InlineText,
  OptionalUrlField,
} from "@/components/author-site/inline-edit";
import { AuthorLinks } from "@/components/author-site/author-links";
import { AuthorPressSection } from "@/components/author-site/author-press-section";
import {
  bookShelfClassName,
  bookShelfItemClassName,
} from "@/components/author-site/book-shelf";
import { NavChips } from "@/components/author-site/nav-chips";
import { SectionGate } from "@/components/author-site/section-gate";
import {
  authorNavWithImprensa,
  emptyAuthorSiteGridBook,
  isAuthorNavLinkVisible,
  isDarkAuthorTheme,
  authorSiteInkHex,
  type AuthorPageData,
} from "@/lib/author-site/page-data";
import {
  authorSiteContrastVars,
  MOBILE_MUTED,
  MOBILE_ON_HERO,
  MOBILE_PAGE_FG,
} from "@/lib/author-site/contrast";
import { cn } from "@/lib/utils";

const SERIF =
  'var(--font-eb-garamond), "Palatino Linotype", Palatino, serif';
const SCRIPT = 'var(--font-script), "Great Vibes", cursive';
const SANS = 'var(--font-sans), ui-sans-serif, system-ui, sans-serif';

export function TemplateAuraRomantica({
  data,
  isEditing,
  onChange,
}: {
  data: AuthorPageData;
  isEditing: boolean;
  onChange: (patch: (current: AuthorPageData) => AuthorPageData) => void;
}) {
  const lightHover = isDarkAuthorTheme(data.theme)
    ? "hover:bg-white/10"
    : "hover:bg-black/5";
  const darkHover = "hover:bg-white/10";
  const storedNav =
    data.header.navLinks.length > 0 ? data.header.navLinks : data.navbar.links;
  const navLinks = storedNav.filter((label) => !isRetiredAuraSection(label));
  const baseLinks = navLinks.length > 0 ? navLinks : ["Início", "Sobre", "Livros"];
  const menuLinks = storedNav.some((label) => isRetiredAuraSection(label))
    ? authorNavWithImprensa(baseLinks)
    : baseLinks;

  function updateNavLinks(navLinks: string[]) {
    onChange((current) => ({
      ...current,
      header: { ...current.header, navLinks },
      navbar: { ...current.navbar, links: navLinks },
    }));
  }

  return (
    <div
      id="topo"
      className={cn(
        "min-h-screen overflow-hidden scroll-smooth pb-24",
        data.theme.bgColor,
        data.theme.fontPrimary,
        MOBILE_PAGE_FG,
      )}
      style={{
        fontFamily: SERIF,
        ...authorSiteContrastVars(
          data.theme,
          authorSiteInkHex(data.textColorId),
        ),
      }}
    >
      <nav
        className="mx-auto flex max-w-6xl flex-col items-center justify-between border-b border-current/10 px-4 py-4 text-xs tracking-widest text-current/55 uppercase md:flex-row"
        style={{ fontFamily: SANS }}
      >
        <NavChips
          links={menuLinks}
          isEditing={isEditing}
          isItemVisible={(label) => isAuthorNavLinkVisible(data, label)}
          onRemove={(index) =>
            updateNavLinks(menuLinks.filter((_, itemIndex) => itemIndex !== index))
          }
          className="flex flex-wrap items-center justify-center gap-6 md:justify-start"
          itemClassName="hover:text-current"
          deleteClassName="text-current/40 hover:text-current"
        />
      </nav>

      <header className="py-12 text-center">
        <InlineText
          as="h1"
          value={data.header.authorName}
          isEditing={isEditing}
          singleLine
          hoverClass={lightHover}
          className="mb-2 text-4xl tracking-widest uppercase md:text-5xl"
          onChange={(authorName) =>
            onChange((current) => ({
              ...current,
              header: { ...current.header, authorName },
            }))
          }
        />
        <InlineText
          as="p"
          value={data.header.tagline}
          isEditing={isEditing}
          singleLine
          hoverClass={lightHover}
          className={cn("text-3xl text-gray-400", MOBILE_MUTED)}
          style={{ fontFamily: SCRIPT }}
          onChange={(tagline) =>
            onChange((current) => ({
              ...current,
              header: { ...current.header, tagline },
            }))
          }
        />
      </header>

      <SectionGate
        section="links"
        label="Links"
        data={data}
        isEditing={isEditing}
        onChange={onChange}
      >
        <AuthorLinks data={data} isEditing={isEditing} onChange={onChange} />
      </SectionGate>

      <SectionGate
        section="sobre"
        label="Sobre"
        data={data}
        isEditing={isEditing}
        onChange={onChange}
      >
      <section
        id="sobre"
        data-ink="hero"
        className={cn("scroll-mt-20 text-white", data.theme.heroBgColor, MOBILE_ON_HERO)}
      >
        <div className="mx-auto flex max-w-6xl flex-col-reverse items-stretch md:flex-row">
          <div className="px-8 py-16 md:w-1/2 md:pr-12">
            <InlineText
              as="h2"
              value={data.hero.greeting}
              isEditing={isEditing}
              singleLine
              hoverClass={darkHover}
              className="mb-8 text-5xl"
              style={{ fontFamily: SCRIPT }}
              onChange={(greeting) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, greeting },
                }))
              }
            />
            <InlineText
              as="p"
              value={data.hero.text}
              isEditing={isEditing}
              hoverClass={darkHover}
              className="mb-8 text-sm leading-relaxed whitespace-pre-line opacity-90"
              onChange={(text) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, text, bio: text },
                }))
              }
            />
            {isEditing ? (
              <InlineText
                as="span"
                value={data.hero.buttonText}
                isEditing={isEditing}
                singleLine
                hoverClass={darkHover}
                className="inline-block cursor-pointer border border-white px-8 py-3 text-xs tracking-widest uppercase transition hover:bg-white hover:text-gray-900"
                onChange={(buttonText) =>
                  onChange((current) => ({
                    ...current,
                    hero: { ...current.hero, buttonText },
                  }))
                }
              />
            ) : (
              <a
                href="#livros"
                className="inline-block cursor-pointer border border-white px-8 py-3 text-xs tracking-widest uppercase transition hover:bg-white hover:text-gray-900"
              >
                {data.hero.buttonText}
              </a>
            )}
          </div>
          <div className="flex h-[70svh] items-end justify-center md:h-auto md:min-h-125 md:w-1/2">
            <ImageSlot
              src={data.hero.authorImage}
              alt={data.header.authorName}
              isEditing={isEditing}
              fallback={data.header.authorName.slice(0, 1) || "A"}
              objectFit="cover"
              className="h-full w-full md:min-h-125"
              imageClassName="object-cover object-top"
              onChange={(authorImage) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, authorImage },
                  about: {
                    ...current.about,
                    image: authorImage,
                    authorImage,
                  },
                }))
              }
            />
          </div>
        </div>
      </section>
      </SectionGate>

      <SectionGate
        section="livros"
        label="Livros"
        data={data}
        isEditing={isEditing}
        onChange={onChange}
      >
      <section id="livros" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20">
        <div className={bookShelfClassName()}>
          {data.booksGrid.map((book, index) => (
            <div key={`${book.title}-${index}`} className={cn(bookShelfItemClassName(data.booksGrid.length), "text-center")}>
              {isEditing && data.booksGrid.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Remover ${book.title}`}
                  onClick={() =>
                    onChange((current) => ({
                      ...current,
                      booksGrid: current.booksGrid.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    }))
                  }
                  className="absolute -top-2 -right-2 z-10 inline-flex size-7 items-center justify-center rounded-full border border-black/10 bg-white text-gray-800 shadow-sm"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
              <BookAnchor href={book.link} isEditing={isEditing}>
                <ImageSlot
                  src={book.cover}
                  alt={book.title || book.alt}
                  isEditing={isEditing}
                  preset="cover"
                  fallback={(book.title || book.alt).slice(0, 1).toUpperCase() || "L"}
                  className="mx-auto mb-6 aspect-2/3 w-full max-w-[14rem] shadow-md transition hover:shadow-xl"
                  imageClassName="h-auto w-full object-cover"
                  onChange={(cover) =>
                    onChange((current) => ({
                      ...current,
                      booksGrid: current.booksGrid.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, cover } : item,
                      ),
                    }))
                  }
                />
              </BookAnchor>
              <InlineText
                as="h4"
                value={book.title}
                isEditing={isEditing}
                singleLine
                hoverClass={lightHover}
                className="mb-4 h-10 text-sm font-bold"
                onChange={(title) =>
                  onChange((current) => ({
                    ...current,
                    booksGrid: current.booksGrid.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, title, alt: title }
                        : item,
                    ),
                  }))
                }
              />
              <InlineText
                as="p"
                value={book.blurb}
                isEditing={isEditing}
                hoverClass={lightHover}
                className={cn("mb-6 grow text-xs leading-relaxed text-gray-500", MOBILE_MUTED)}
                onChange={(blurb) =>
                  onChange((current) => ({
                    ...current,
                    booksGrid: current.booksGrid.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, blurb } : item,
                    ),
                  }))
                }
              />
              <BookAnchor href={book.link} isEditing={isEditing}>
                <span
                  className={cn(
                    "inline-block px-4 py-2 text-xs tracking-widest text-white uppercase transition hover:bg-gray-700",
                    data.theme.buttonColor,
                  )}
                >
                  Ver livro
                </span>
              </BookAnchor>
              <OptionalUrlField
                href={book.link}
                isEditing={isEditing}
                onChange={(link) =>
                  onChange((current) => ({
                    ...current,
                    booksGrid: current.booksGrid.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, link } : item,
                    ),
                  }))
                }
              />
            </div>
          ))}
        </div>
        {isEditing && data.booksGrid.length < 8 ? (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() =>
                onChange((current) => ({
                  ...current,
                  booksGrid: [...current.booksGrid, emptyAuthorSiteGridBook()],
                }))
              }
              className="inline-flex items-center gap-2 border border-dashed border-gray-400 px-4 py-2 text-xs tracking-widest uppercase"
            >
              <Plus className="size-3.5" />
              Adicionar livro
            </button>
          </div>
        ) : null}
      </section>
      </SectionGate>

      <AuthorPressSection data={data} isEditing={isEditing} onChange={onChange} />

      <footer
        className={cn(
          "py-4 text-center text-[10px] tracking-widest text-white/80 uppercase",
          data.theme.buttonColor,
        )}
      >
        COPYRIGHT © 2026 {data.header.authorName} | <span className="normal-case">Sapimo</span>
      </footer>
    </div>
  );
}

function isRetiredAuraSection(label: string) {
  const key = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
  return (
    key.includes("blog") ||
    key.includes("loja") ||
    key.includes("shop") ||
    key.includes("contato")
  );
}

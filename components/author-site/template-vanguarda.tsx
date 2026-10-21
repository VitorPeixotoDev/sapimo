"use client";

import { Heart, Plus, Trash2 } from "lucide-react";
import { AuthorLinks } from "@/components/author-site/author-links";
import { AuthorPressSection } from "@/components/author-site/author-press-section";
import {
  bookShelfClassName,
  bookShelfItemClassName,
} from "@/components/author-site/book-shelf";
import {
  BookAnchor,
  ImageSlot,
  InlineText,
  OptionalUrlField,
} from "@/components/author-site/inline-edit";
import { SectionGate } from "@/components/author-site/section-gate";
import {
  emptyAuthorSiteGridBook,
  isDarkAuthorTheme,
  authorSiteInkHex,
  type AuthorPageData,
} from "@/lib/author-site/page-data";
import {
  authorSiteContrastVars,
  MOBILE_MUTED,
  MOBILE_ON_DARK,
  MOBILE_ON_DARK_MUTED,
  MOBILE_PAGE_FG,
} from "@/lib/author-site/contrast";
import { cn } from "@/lib/utils";

const SERIF =
  'var(--font-eb-garamond), "Palatino Linotype", Palatino, serif';
const SANS = 'var(--font-sans), ui-sans-serif, system-ui, sans-serif';

export function TemplateVanguarda({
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

  return (
    <div
      id="topo"
      className={cn(
        "min-h-screen overflow-hidden scroll-smooth",
        data.theme.bgColor,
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
        className="flex w-full items-center justify-between border-b border-gray-300 px-8 py-4"
        style={{ fontFamily: SANS }}
      >
        <InlineText
          as="span"
          value={data.navbar.brand}
          isEditing={isEditing}
          singleLine
          hoverClass={lightHover}
          className={cn(
            "text-xl font-bold tracking-tighter",
            data.theme.fontFamilySecondary,
          )}
          onChange={(brand) =>
            onChange((current) => ({
              ...current,
              navbar: { ...current.navbar, brand },
            }))
          }
        />
      </nav>

      <section className="mx-auto flex min-h-[70vh] max-w-7xl flex-col-reverse items-center justify-between px-0 pt-0 md:flex-row md:px-8 md:pt-16">
        <div className="z-10 w-full px-8 py-10 md:w-1/2 md:py-0">
          <InlineText
            as="h1"
            value={data.hero.title}
            isEditing={isEditing}
            hoverClass={lightHover}
            className={cn(
              "mb-6 text-5xl leading-tight font-medium whitespace-pre-line uppercase md:text-7xl",
              data.theme.fontFamilyPrimary,
            )}
            onChange={(title) =>
              onChange((current) => ({
                ...current,
                hero: { ...current.hero, title },
              }))
            }
          />
          <div style={{ fontFamily: SANS }}>
            <InlineText
              as="p"
              value={data.hero.bio}
              isEditing={isEditing}
              hoverClass={lightHover}
              className={cn(
                "max-w-md text-xs leading-relaxed tracking-widest text-gray-600 uppercase md:text-sm",
                data.theme.fontFamilySecondary,
                MOBILE_MUTED,
              )}
              onChange={(bio) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, bio },
                }))
              }
            />
          </div>
        </div>
        <div className="relative w-full md:mt-0 md:flex md:w-1/2 md:justify-end">
          <ImageSlot
            src={data.hero.authorImage}
            alt="Autor"
            isEditing={isEditing}
            grayscale
            objectFit="cover"
            fallback={data.header.authorName.slice(0, 1).toUpperCase() || "A"}
            className="h-[70svh] w-full overflow-hidden drop-shadow-2xl md:h-auto md:max-w-lg md:overflow-visible md:bg-transparent"
            imageClassName="h-full w-full object-cover object-top md:max-h-[28rem] md:object-contain md:object-bottom"
            onChange={(authorImage) =>
              onChange((current) => ({
                ...current,
                hero: { ...current.hero, authorImage },
              }))
            }
          />
        </div>
      </section>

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
        section="destaque"
        label="Destaque"
        data={data}
        isEditing={isEditing}
        onChange={onChange}
      >
      <section
        id="destaque"
        className="mx-auto flex max-w-6xl scroll-mt-20 flex-col items-center gap-16 border-t border-gray-300 px-8 py-24 md:flex-row"
      >
        <ImageSlot
          src={data.featuredBook.coverImage}
          alt={data.featuredBook.title}
          isEditing={isEditing}
          preset="cover"
          fallback={data.featuredBook.title.slice(0, 1).toUpperCase() || "L"}
          className="aspect-2/3 w-full shrink-0 shadow-2xl shadow-black/20 md:w-1/3"
          onChange={(coverImage) =>
            onChange((current) => ({
              ...current,
              featuredBook: { ...current.featuredBook, coverImage },
            }))
          }
        />
        <div className="md:w-2/3">
          <InlineText
            as="h2"
            value={data.featuredBook.title}
            isEditing={isEditing}
            singleLine
            hoverClass={lightHover}
            className={cn(
              "mb-4 text-5xl md:text-6xl",
              data.theme.fontFamilyPrimary,
            )}
            onChange={(title) =>
              onChange((current) => ({
                ...current,
                featuredBook: { ...current.featuredBook, title },
              }))
            }
          />
          <div
            className="mb-8 flex flex-wrap gap-8 border-b border-current/20 pb-4 text-sm tracking-widest text-current/55 uppercase"
            style={{ fontFamily: SANS }}
          >
            <InlineText
              as="span"
              value={data.featuredBook.author}
              isEditing={isEditing}
              singleLine
              hoverClass={lightHover}
              onChange={(author) =>
                onChange((current) => ({
                  ...current,
                  featuredBook: { ...current.featuredBook, author },
                }))
              }
            />
            <InlineText
              as="span"
              value={data.featuredBook.subtitle}
              isEditing={isEditing}
              singleLine
              hoverClass={lightHover}
              onChange={(subtitle) =>
                onChange((current) => ({
                  ...current,
                  featuredBook: { ...current.featuredBook, subtitle },
                }))
              }
            />
          </div>
          <InlineText
            as="p"
            value={data.featuredBook.description}
            isEditing={isEditing}
            hoverClass={lightHover}
            className={cn(
              "mb-10 text-sm leading-relaxed text-current/80",
              data.theme.fontFamilyPrimary,
            )}
            onChange={(description) =>
              onChange((current) => ({
                ...current,
                featuredBook: { ...current.featuredBook, description },
              }))
            }
          />
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex flex-col items-center">
              <BookAnchor
                href={data.featuredBook.link}
                isEditing={isEditing}
                className="inline-flex"
              >
                <span className="inline-flex items-center gap-2 rounded-full bg-gray-400/30 px-6 py-2 text-sm tracking-wider text-current uppercase">
                  <InlineText
                    as="span"
                    value={data.featuredBook.primaryButton}
                    isEditing={isEditing}
                    singleLine
                    hoverClass={lightHover}
                    onChange={(primaryButton) =>
                      onChange((current) => ({
                        ...current,
                        featuredBook: { ...current.featuredBook, primaryButton },
                      }))
                    }
                  />
                </span>
              </BookAnchor>
              <OptionalUrlField
                href={data.featuredBook.link}
                isEditing={isEditing}
                onChange={(link) =>
                  onChange((current) => ({
                    ...current,
                    featuredBook: { ...current.featuredBook, link },
                  }))
                }
              />
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-current/30 px-6 py-2 text-sm tracking-wider text-current/70 uppercase">
              <Heart className="size-3.5" />
              <InlineText
                as="span"
                value={data.featuredBook.secondaryButton}
                isEditing={isEditing}
                singleLine
                hoverClass={lightHover}
                onChange={(secondaryButton) =>
                  onChange((current) => ({
                    ...current,
                    featuredBook: { ...current.featuredBook, secondaryButton },
                  }))
                }
              />
            </span>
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
      <section id="livros" className="mx-auto max-w-7xl scroll-mt-20 px-8 pb-24">
        <div className={bookShelfClassName("py-4")}>
          {data.booksGrid.map((book, index) => (
            <div key={`${book.alt}-${index}`} className={bookShelfItemClassName(data.booksGrid.length)}>
              {isEditing && data.booksGrid.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Remover ${book.alt}`}
                  onClick={() =>
                    onChange((current) => ({
                      ...current,
                      booksGrid: current.booksGrid.filter(
                        (_, item) => item !== index,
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
                  alt={book.alt}
                  isEditing={isEditing}
                  preset="cover"
                  fallback={book.alt.slice(0, 1).toUpperCase() || "L"}
                  className="aspect-2/3 w-full max-w-40 shadow-lg transition-transform hover:-translate-y-2"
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
          <div className="mt-6 flex justify-center">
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
              Adicionar capa
            </button>
          </div>
        ) : null}
      </section>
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
        data-ink="dark"
        className={cn(
          "scroll-mt-20 px-8 py-24 text-white",
          data.theme.darkColor,
          MOBILE_ON_DARK,
        )}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-16 md:flex-row">
          <div className="md:w-2/3">
            <InlineText
              as="h3"
              value={data.articleSection.title}
              isEditing={isEditing}
              hoverClass={darkHover}
              className={cn(
                "mb-12 text-4xl leading-tight md:text-5xl",
                data.theme.fontFamilyPrimary,
              )}
              onChange={(title) =>
                onChange((current) => ({
                  ...current,
                  articleSection: { ...current.articleSection, title },
                }))
              }
            />
            <InlineText
              as="p"
              value={data.articleSection.text}
              isEditing={isEditing}
              hoverClass={darkHover}
              className={cn(
                "mb-16 text-sm leading-relaxed whitespace-pre-line text-gray-300 md:text-base",
                data.theme.fontFamilyPrimary,
                MOBILE_ON_DARK_MUTED,
              )}
              onChange={(text) =>
                onChange((current) => ({
                  ...current,
                  articleSection: { ...current.articleSection, text },
                }))
              }
            />
            <div style={{ fontFamily: SANS }}>
              <InlineText
                as="p"
                value={data.articleSection.quote}
                isEditing={isEditing}
                hoverClass={darkHover}
                className={cn(
                  "border-t border-gray-600 pt-8 text-sm tracking-widest text-gray-400 uppercase",
                  data.theme.fontFamilySecondary,
                  MOBILE_ON_DARK_MUTED,
                )}
                onChange={(quote) =>
                  onChange((current) => ({
                    ...current,
                    articleSection: { ...current.articleSection, quote },
                  }))
                }
              />
            </div>
          </div>
          <div className="flex items-center justify-center md:w-1/3">
            <ImageSlot
              src={data.articleSection.sideImage}
              alt="Capa secundária"
              isEditing={isEditing}
              preset="cover"
              fallback="C"
              className="aspect-2/3 w-64 bg-white p-2 shadow-2xl shadow-black/50"
              onChange={(sideImage) =>
                onChange((current) => ({
                  ...current,
                  articleSection: { ...current.articleSection, sideImage },
                }))
              }
            />
          </div>
        </div>
      </section>
      </SectionGate>

      <AuthorPressSection data={data} isEditing={isEditing} onChange={onChange} />
    </div>
  );
}

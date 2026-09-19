"use client";

import {
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  BookAnchor,
  ImageSlot,
  InlineText,
  OptionalUrlField,
} from "@/components/author-site/inline-edit";
import { NavChips } from "@/components/author-site/nav-chips";
import {
  emptyAuthorSiteGridBook,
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
  const navLinks =
    data.header.navLinks.length > 0
      ? data.header.navLinks
      : data.navbar.links;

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
          links={navLinks}
          isEditing={isEditing}
          onRemove={(index) =>
            updateNavLinks(navLinks.filter((_, itemIndex) => itemIndex !== index))
          }
          className="mb-4 flex flex-wrap items-center justify-center gap-6 md:mb-0"
          itemClassName="hover:text-current"
          deleteClassName="text-current/40 hover:text-current"
        />
        <div className="flex gap-4">
          <span className="cursor-pointer hover:text-current">FB</span>
          <span className="cursor-pointer hover:text-current">TW</span>
          <span className="cursor-pointer hover:text-current">IG</span>
        </div>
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

      <section id="blog" className="scroll-mt-20 px-4 py-20 text-center">
        <InlineText
          as="h3"
          value={data.media.title}
          isEditing={isEditing}
          singleLine
          hoverClass={lightHover}
          className="mb-1 text-lg"
          onChange={(title) =>
            onChange((current) => ({
              ...current,
              media: { ...current.media, title },
            }))
          }
        />
        <InlineText
          as="p"
          value={data.media.subtitle}
          isEditing={isEditing}
          singleLine
          hoverClass={lightHover}
          className={cn("mb-8 text-sm text-gray-500 italic", MOBILE_MUTED)}
          onChange={(subtitle) =>
            onChange((current) => ({
              ...current,
              media: { ...current.media, subtitle },
            }))
          }
        />
        <div className="relative mx-auto aspect-video max-w-3xl bg-black shadow-xl">
          <ImageSlot
            src={data.media.videoThumbnail}
            alt={data.media.title || "Destaque"}
            isEditing={isEditing}
            fallback={(data.media.title || "D").slice(0, 1).toUpperCase()}
            className="size-full"
            imageClassName="opacity-90"
            onChange={(videoThumbnail) =>
              onChange((current) => ({
                ...current,
                media: { ...current.media, videoThumbnail },
              }))
            }
          />
        </div>
      </section>

      <section
        id="contato"
        className={cn("scroll-mt-20 px-4 py-12", data.theme.lightBgColor)}
      >
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-6 md:flex-row">
          <InlineText
            as="h3"
            value={data.newsletter.title}
            isEditing={isEditing}
            singleLine
            hoverClass={lightHover}
              className={cn("text-3xl whitespace-nowrap text-gray-500", MOBILE_MUTED)}
            style={{ fontFamily: SCRIPT }}
            onChange={(title) =>
              onChange((current) => ({
                ...current,
                newsletter: { ...current.newsletter, title },
              }))
            }
          />
          <form
            className="flex w-full md:w-auto"
            onSubmit={(event) => event.preventDefault()}
          >
            <input
              type="email"
              placeholder={data.newsletter.placeholder}
              readOnly={isEditing}
              className="w-full border border-gray-300 px-4 py-2 text-sm focus:border-gray-500 focus:outline-none md:w-64"
            />
            <InlineText
              as="span"
              value={data.newsletter.buttonText}
              isEditing={isEditing}
              singleLine
              hoverClass="hover:bg-white/10"
              className={cn(
                "inline-flex items-center px-6 py-2 text-xs tracking-widest text-white uppercase transition hover:bg-gray-700",
                data.theme.buttonColor,
              )}
              onChange={(buttonText) =>
                onChange((current) => ({
                  ...current,
                  newsletter: { ...current.newsletter, buttonText },
                }))
              }
            />
          </form>
        </div>
        {isEditing ? (
          <div className="mx-auto mt-4 max-w-4xl text-center">
            <InlineText
              as="span"
              value={data.newsletter.placeholder}
              isEditing={isEditing}
              singleLine
              hoverClass={lightHover}
              className="text-xs tracking-widest text-gray-400 uppercase"
              onChange={(placeholder) =>
                onChange((current) => ({
                  ...current,
                  newsletter: { ...current.newsletter, placeholder },
                }))
              }
            />
          </div>
        ) : null}
      </section>

      <section id="livros" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 lg:grid-cols-5">
          {data.booksGrid.map((book, index) => (
            <div key={`${book.title}-${index}`} className="relative flex flex-col text-center">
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
                  className="mb-6 aspect-2/3 w-full shadow-md transition hover:shadow-xl"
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

      <section
        className={cn(
          "border-t border-gray-200 px-4 py-16",
          data.theme.lightBgColor,
        )}
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 text-center md:grid-cols-3">
          <div className="flex flex-col items-center">
            <h5 className="mb-6 text-xs tracking-widest text-gray-500 uppercase">
              Merchandise
            </h5>
            <div className="flex size-24 cursor-pointer items-center justify-center rounded-full border border-gray-400 transition hover:bg-white">
              <InlineText
                as="span"
                value={data.footerWidgets.merchText}
                isEditing={isEditing}
                singleLine
                hoverClass={lightHover}
                className="text-3xl text-gray-600"
                style={{ fontFamily: SCRIPT }}
                onChange={(merchText) =>
                  onChange((current) => ({
                    ...current,
                    footerWidgets: { ...current.footerWidgets, merchText },
                  }))
                }
              />
            </div>
          </div>

          <div className="flex flex-col items-center">
            <h5 className="mb-6 text-xs tracking-widest text-gray-500 uppercase">
              Instagram
            </h5>
            <div className="flex gap-2">
              {data.footerWidgets.instagramImages.map((img, index) => (
                <div key={`${img}-${index}`} className="relative">
                  {isEditing && data.footerWidgets.instagramImages.length > 1 ? (
                    <button
                      type="button"
                      aria-label="Remover foto do Instagram"
                      onClick={() =>
                        onChange((current) => ({
                          ...current,
                          footerWidgets: {
                            ...current.footerWidgets,
                            instagramImages:
                              current.footerWidgets.instagramImages.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                          },
                        }))
                      }
                      className="absolute -top-2 -right-2 z-10 inline-flex size-6 items-center justify-center rounded-full border border-black/10 bg-white text-gray-800 shadow-sm"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  ) : null}
                  <ImageSlot
                    src={img}
                    alt="Instagram"
                    isEditing={isEditing}
                    preset="thumb"
                    fallback="IG"
                    className="size-20 cursor-pointer transition hover:opacity-80"
                    onChange={(url) =>
                      onChange((current) => ({
                        ...current,
                        footerWidgets: {
                          ...current.footerWidgets,
                          instagramImages:
                            current.footerWidgets.instagramImages.map(
                              (item, itemIndex) =>
                                itemIndex === index ? url : item,
                            ),
                        },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
            {isEditing && data.footerWidgets.instagramImages.length < 6 ? (
              <button
                type="button"
                onClick={() =>
                  onChange((current) => ({
                    ...current,
                    footerWidgets: {
                      ...current.footerWidgets,
                      instagramImages: [
                        ...current.footerWidgets.instagramImages,
                        "",
                      ],
                    },
                  }))
                }
                className="mt-3 inline-flex items-center gap-1 text-xs tracking-widest text-gray-400 uppercase hover:text-gray-700"
              >
                <Plus className="size-3" />
                Foto
              </button>
            ) : null}
          </div>

          <div className="flex flex-col items-center justify-center">
            <h5 className="mb-6 text-xs tracking-widest text-gray-500 uppercase">
              Pesquisar
            </h5>
            <div className="mb-8 flex w-full max-w-xs border-b border-gray-300 pb-1">
              <Search className="mr-2 size-4 text-gray-400" strokeWidth={1.6} />
              <input
                type="text"
                readOnly={isEditing}
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <InlineText
              as="p"
              value={data.footerWidgets.quote}
              isEditing={isEditing}
              singleLine
              hoverClass={lightHover}
              className="text-2xl text-gray-500"
              style={{ fontFamily: SCRIPT }}
              onChange={(quote) =>
                onChange((current) => ({
                  ...current,
                  footerWidgets: { ...current.footerWidgets, quote },
                }))
              }
            />
          </div>
        </div>
      </section>

      <footer
        className={cn(
          "py-4 text-center text-[10px] tracking-widest text-white/80 uppercase",
          data.theme.buttonColor,
        )}
      >
        COPYRIGHT © 2026 {data.header.authorName} | SAPIMO
      </footer>
    </div>
  );
}

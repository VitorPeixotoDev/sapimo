"use client";

import {
  Award,
  BookOpen,
  Heart,
  Plus,
  Search,
  ShoppingBag,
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
  emptyAuthorSiteShopBook,
  emptyAuthorSiteStat,
  isDarkAuthorTheme,
  authorSiteInkHex,
  themeAccentText,
  type AuthorPageData,
} from "@/lib/author-site/page-data";
import {
  authorSiteContrastVars,
  MOBILE_ACCENT,
  MOBILE_MUTED,
  MOBILE_PAGE_FG,
} from "@/lib/author-site/contrast";
import { cn } from "@/lib/utils";

const SERIF =
  'var(--font-eb-garamond), "Palatino Linotype", Palatino, serif';
const SANS = 'var(--font-sans), ui-sans-serif, system-ui, sans-serif';

export function TemplateProfissionalModerno({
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
  const displayName = data.hero.name.replace(/\n/g, " ");
  const accentText = themeAccentText(data.theme);

  return (
    <div
      id="topo"
      className={cn(
        "min-h-screen overflow-hidden scroll-smooth pb-24 font-sans",
        data.theme.bgColor,
        MOBILE_PAGE_FG,
      )}
      style={{
        fontFamily: SANS,
        ...authorSiteContrastVars(
          data.theme,
          authorSiteInkHex(data.textColorId),
        ),
      }}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-8 py-6">
        <div className="flex items-center gap-2 text-xl font-bold">
          <BookOpen
            className={cn("size-5", accentText, MOBILE_ACCENT)}
            strokeWidth={1.8}
          />
          <InlineText
            as="span"
            value={data.navbar.brand}
            isEditing={isEditing}
            singleLine
            hoverClass={lightHover}
            onChange={(brand) =>
              onChange((current) => ({
                ...current,
                navbar: { ...current.navbar, brand },
              }))
            }
          />
        </div>
        <NavChips
          links={data.navbar.links}
          isEditing={isEditing}
          onRemove={(index) =>
            onChange((current) => {
              const links = current.navbar.links.filter(
                (_, itemIndex) => itemIndex !== index,
              );
              return {
                ...current,
                navbar: { ...current.navbar, links },
                header: { ...current.header, navLinks: links },
              };
            })
          }
          className="hidden gap-8 text-xs font-bold tracking-widest text-current/60 uppercase md:flex"
          itemClassName="hover:text-current"
          deleteClassName="text-current/40 hover:text-current"
        />
        <div className="flex gap-4 text-gray-600">
          <Heart className="size-4" strokeWidth={1.6} />
          <ShoppingBag className="size-4" strokeWidth={1.6} />
          <Search className="size-4" strokeWidth={1.6} />
        </div>
      </nav>

      <section
        id="destaque"
        className="mx-auto flex max-w-7xl scroll-mt-20 flex-col-reverse items-center justify-between px-0 pt-0 md:flex-row md:px-8 md:pt-20"
      >
        <div className="mt-10 w-full px-8 md:mt-0 md:w-1/2 md:px-0">
          <InlineText
            as="h1"
            value={data.hero.name}
            isEditing={isEditing}
            hoverClass={lightHover}
            className={cn(
              "mb-4 text-5xl leading-tight font-medium whitespace-pre-line md:text-6xl",
              data.theme.fontFamilyPrimary,
            )}
            style={{ fontFamily: SERIF }}
            onChange={(name) =>
              onChange((current) => ({
                ...current,
                hero: { ...current.hero, name },
              }))
            }
          />
          <InlineText
            as="p"
            value={data.hero.roles}
            isEditing={isEditing}
            singleLine
            hoverClass={lightHover}
            className={cn(
              "mb-6 text-xs font-bold tracking-widest uppercase",
              accentText,
              MOBILE_ACCENT,
            )}
            onChange={(roles) =>
              onChange((current) => ({
                ...current,
                hero: { ...current.hero, roles },
              }))
            }
          />
          <InlineText
            as="p"
            value={data.hero.bio}
            isEditing={isEditing}
            hoverClass={lightHover}
            className={cn(
              "mb-8 max-w-md text-sm leading-relaxed text-gray-500",
              MOBILE_MUTED,
            )}
            onChange={(bio) =>
              onChange((current) => ({
                ...current,
                hero: { ...current.hero, bio },
              }))
            }
          />
          <div className={cn("mb-8 flex gap-4", accentText, MOBILE_ACCENT)}>
            <Award className="size-8" strokeWidth={1.4} />
            <Award className="size-8" strokeWidth={1.4} />
            <Award className="size-8" strokeWidth={1.4} />
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-bold tracking-widest text-current/50 uppercase">
            {data.hero.socialLinks.map((social, index) => (
              <span key={`${social}-${index}`} className="flex items-center gap-1">
                <span>{social}</span>
                {isEditing && data.hero.socialLinks.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Remover ${social}`}
                    onClick={() =>
                      onChange((current) => ({
                        ...current,
                        hero: {
                          ...current.hero,
                          socialLinks: current.hero.socialLinks.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                        },
                      }))
                    }
                    className="text-current/40 hover:text-current"
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
        </div>
        <div className="flex h-[70svh] w-full items-end justify-center md:h-125 md:w-1/2 md:justify-end">
          <ImageSlot
            src={data.hero.authorImage}
            alt={displayName}
            isEditing={isEditing}
            objectFit="cover"
            fallback={displayName.slice(0, 1).toUpperCase() || "A"}
            className="h-full w-full overflow-hidden drop-shadow-xl md:max-w-lg md:overflow-visible md:bg-transparent"
            imageClassName="h-full w-full object-cover object-top md:object-contain md:object-bottom"
            onChange={(authorImage) =>
              onChange((current) => ({
                ...current,
                hero: { ...current.hero, authorImage },
              }))
            }
          />
        </div>
      </section>

      <section
        id="contato"
        className="relative z-10 mx-auto -mt-10 max-w-5xl scroll-mt-20 px-8"
      >
        <div
          className={cn(
            "flex flex-col items-center gap-8 p-8 shadow-sm md:flex-row md:gap-12 md:p-16",
            data.theme.boxBgColor,
          )}
        >
          <div
            className={cn(
              "w-full shrink-0 border-4 bg-white p-8 text-center md:w-1/3",
              data.theme.accentBorder,
            )}
          >
            <InlineText
              as="h2"
              value={data.highlightBlock.statNumber}
              isEditing={isEditing}
              singleLine
              hoverClass={lightHover}
              className={cn(
                "mb-2 text-6xl font-bold",
                data.theme.fontFamilyPrimary,
              )}
              style={{ fontFamily: SERIF }}
              onChange={(statNumber) =>
                onChange((current) => ({
                  ...current,
                  highlightBlock: { ...current.highlightBlock, statNumber },
                }))
              }
            />
            <InlineText
              as="p"
              value={data.highlightBlock.statText}
              isEditing={isEditing}
              hoverClass={lightHover}
              className={cn(
                "text-xs font-bold tracking-widest text-gray-500 uppercase whitespace-pre-line",
                MOBILE_MUTED,
              )}
              onChange={(statText) =>
                onChange((current) => ({
                  ...current,
                  highlightBlock: { ...current.highlightBlock, statText },
                }))
              }
            />
          </div>
          <div className="w-full md:w-2/3">
            <InlineText
              as="p"
              value={data.highlightBlock.quote}
              isEditing={isEditing}
              hoverClass={lightHover}
              className={cn(
                "mb-6 text-lg leading-relaxed text-gray-700 italic md:text-xl",
                data.theme.fontFamilyPrimary,
                MOBILE_PAGE_FG,
              )}
              style={{ fontFamily: SERIF }}
              onChange={(quote) =>
                onChange((current) => ({
                  ...current,
                  highlightBlock: { ...current.highlightBlock, quote },
                }))
              }
            />
            <div className="flex items-center gap-4">
              <InlineText
                as="span"
                value={data.highlightBlock.signature}
                isEditing={isEditing}
                singleLine
                hoverClass={lightHover}
                className="text-xs font-bold tracking-widest text-gray-500 uppercase"
                onChange={(signature) =>
                  onChange((current) => ({
                    ...current,
                    highlightBlock: { ...current.highlightBlock, signature },
                  }))
                }
              />
              {isEditing || data.highlightBlock.signatureImage ? (
                <ImageSlot
                  src={data.highlightBlock.signatureImage}
                  alt="Assinatura"
                  isEditing={isEditing}
                  preset="signature"
                  objectFit="contain"
                  fallback="✍"
                  className="h-8 w-24 overflow-visible bg-transparent opacity-60"
                  imageClassName="h-8 w-full object-contain object-left"
                  onChange={(signatureImage) =>
                    onChange((current) => ({
                      ...current,
                      highlightBlock: {
                        ...current.highlightBlock,
                        signatureImage,
                      },
                    }))
                  }
                />
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section
        id="sobre"
        className="mx-auto flex max-w-7xl scroll-mt-20 flex-col items-center gap-10 px-0 py-16 md:flex-row md:gap-16 md:px-8 md:py-24"
      >
        <div className="w-full md:w-1/2">
          <ImageSlot
            src={data.about.authorImage}
            alt="Sobre o autor"
            isEditing={isEditing}
            objectFit="cover"
            fallback={displayName.slice(0, 1).toUpperCase() || "A"}
            className="mx-auto h-[70svh] w-full overflow-hidden drop-shadow-lg md:h-auto md:max-w-md md:overflow-visible md:bg-transparent"
            imageClassName="h-full w-full object-cover object-top md:object-contain"
            onChange={(authorImage) =>
              onChange((current) => ({
                ...current,
                about: { ...current.about, authorImage, image: authorImage },
              }))
            }
          />
        </div>
        <div className="w-full px-8 md:w-1/2 md:px-0">
          <InlineText
            as="p"
            value={data.about.tagline}
            isEditing={isEditing}
            singleLine
            hoverClass={lightHover}
            className={cn(
              "mb-2 text-xs font-bold tracking-widest uppercase",
              accentText,
              MOBILE_ACCENT,
            )}
            onChange={(tagline) =>
              onChange((current) => ({
                ...current,
                about: { ...current.about, tagline },
              }))
            }
          />
          <InlineText
            as="h2"
            value={data.about.title}
            isEditing={isEditing}
            singleLine
            hoverClass={lightHover}
            className={cn(
              "mb-6 text-4xl md:text-5xl",
              data.theme.fontFamilyPrimary,
            )}
            style={{ fontFamily: SERIF }}
            onChange={(title) =>
              onChange((current) => ({
                ...current,
                about: { ...current.about, title },
              }))
            }
          />
          <InlineText
            as="p"
            value={data.about.text}
            isEditing={isEditing}
            hoverClass={lightHover}
            className={cn("mb-10 text-sm leading-relaxed text-gray-500", MOBILE_MUTED)}
            onChange={(text) =>
              onChange((current) => ({
                ...current,
                about: { ...current.about, text },
              }))
            }
          />
          <div className="mb-10 flex flex-wrap gap-8 border-b border-gray-200 pb-8">
            {data.about.stats.map((stat, index) => (
              <div key={`${stat.label}-${index}`} className="relative min-w-20">
                {isEditing && data.about.stats.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Remover ${stat.label}`}
                    onClick={() =>
                      onChange((current) => ({
                        ...current,
                        about: {
                          ...current.about,
                          stats: current.about.stats.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                        },
                      }))
                    }
                    className="absolute -top-3 -right-3 text-gray-400 hover:text-black"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                ) : null}
                <InlineText
                  as="p"
                  value={stat.value}
                  isEditing={isEditing}
                  singleLine
                  hoverClass={lightHover}
                  className={cn(
                    "mb-1 text-3xl font-bold",
                    accentText,
              MOBILE_ACCENT,
                  )}
                  onChange={(value) =>
                    onChange((current) => ({
                      ...current,
                      about: {
                        ...current.about,
                        stats: current.about.stats.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, value } : item,
                        ),
                      },
                    }))
                  }
                />
                <InlineText
                  as="p"
                  value={stat.label}
                  isEditing={isEditing}
                  singleLine
                  hoverClass={lightHover}
                  className="text-[10px] font-bold tracking-widest text-gray-400 uppercase"
                  onChange={(label) =>
                    onChange((current) => ({
                      ...current,
                      about: {
                        ...current.about,
                        stats: current.about.stats.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, label } : item,
                        ),
                      },
                    }))
                  }
                />
              </div>
            ))}
          </div>
          {isEditing && data.about.stats.length < 5 ? (
            <button
              type="button"
              onClick={() =>
                onChange((current) => ({
                  ...current,
                  about: {
                    ...current.about,
                    stats: [...current.about.stats, emptyAuthorSiteStat()],
                  },
                }))
              }
              className="mb-8 inline-flex items-center gap-2 text-[10px] font-bold tracking-widest text-gray-400 uppercase"
            >
              <Plus className="size-3.5" />
              Adicionar estatística
            </button>
          ) : null}
          <InlineText
            as="span"
            value={data.about.buttonText}
            isEditing={isEditing}
            singleLine
            hoverClass="hover:bg-black/10"
            className={cn(
              "inline-block px-8 py-4 text-xs font-bold tracking-widest text-white uppercase",
              data.theme.accentBg,
            )}
            onChange={(buttonText) =>
              onChange((current) => ({
                ...current,
                about: { ...current.about, buttonText },
              }))
            }
          />
        </div>
      </section>

      <section
        id="livros"
        className="mx-auto max-w-7xl scroll-mt-20 border-t border-gray-200 px-8 pt-12"
      >
        <div className="mb-12 flex items-end justify-between gap-6">
          <div>
            <InlineText
              as="p"
              value={data.booksSection.tagline}
              isEditing={isEditing}
              singleLine
              hoverClass={lightHover}
              className={cn(
                "mb-2 text-xs font-bold tracking-widest uppercase",
                accentText,
              MOBILE_ACCENT,
              )}
              onChange={(tagline) =>
                onChange((current) => ({
                  ...current,
                  booksSection: { ...current.booksSection, tagline },
                }))
              }
            />
            <InlineText
              as="h2"
              value={data.booksSection.title}
              isEditing={isEditing}
              singleLine
              hoverClass={lightHover}
              className={cn(
                "text-3xl md:text-4xl",
                data.theme.fontFamilyPrimary,
              )}
              style={{ fontFamily: SERIF }}
              onChange={(title) =>
                onChange((current) => ({
                  ...current,
                  booksSection: { ...current.booksSection, title },
                }))
              }
            />
          </div>
          <InlineText
            as="span"
            value={data.booksSection.viewAllText}
            isEditing={isEditing}
            singleLine
            hoverClass={lightHover}
            className="border-b border-current/30 pb-1 text-xs font-bold tracking-widest text-current/50 uppercase hover:text-current"
            onChange={(viewAllText) =>
              onChange((current) => ({
                ...current,
                booksSection: { ...current.booksSection, viewAllText },
              }))
            }
          />
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          {data.booksSection.books.map((book, index) => (
            <div
              key={`${book.title}-${index}`}
              className="group relative flex flex-col items-center"
            >
              {isEditing && data.booksSection.books.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Remover ${book.title}`}
                  onClick={() =>
                    onChange((current) => ({
                      ...current,
                      booksSection: {
                        ...current.booksSection,
                        books: current.booksSection.books.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      },
                    }))
                  }
                  className="absolute top-2 right-2 z-10 inline-flex size-7 items-center justify-center rounded-full border border-black/10 bg-white text-gray-800 shadow-sm"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
              <BookAnchor href={book.link} isEditing={isEditing} className="mb-4 w-full">
                <div className="bg-white p-4 shadow-sm transition-shadow group-hover:shadow-lg">
                  <ImageSlot
                    src={book.cover}
                    alt={book.title}
                    isEditing={isEditing}
                    preset="cover"
                    fallback={book.title.slice(0, 1).toUpperCase() || "L"}
                    className="aspect-2/3 w-full"
                    onChange={(cover) =>
                      onChange((current) => ({
                        ...current,
                        booksSection: {
                          ...current.booksSection,
                          books: current.booksSection.books.map(
                            (item, itemIndex) =>
                              itemIndex === index ? { ...item, cover } : item,
                          ),
                        },
                      }))
                    }
                  />
                </div>
              </BookAnchor>
              <OptionalUrlField
                href={book.link}
                isEditing={isEditing}
                onChange={(link) =>
                  onChange((current) => ({
                    ...current,
                    booksSection: {
                      ...current.booksSection,
                      books: current.booksSection.books.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, link } : item,
                      ),
                    },
                  }))
                }
              />
              <InlineText
                as="p"
                value={book.price}
                isEditing={isEditing}
                singleLine
                hoverClass={lightHover}
                className={cn(
                  "mb-2 text-sm font-bold tracking-widest",
                  accentText,
              MOBILE_ACCENT,
                )}
                onChange={(price) =>
                  onChange((current) => ({
                    ...current,
                    booksSection: {
                      ...current.booksSection,
                      books: current.booksSection.books.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, price } : item,
                      ),
                    },
                  }))
                }
              />
              <InlineText
                as="h3"
                value={book.title}
                isEditing={isEditing}
                singleLine
                hoverClass={lightHover}
                className={cn("text-lg", data.theme.fontFamilyPrimary)}
                style={{ fontFamily: SERIF }}
                onChange={(title) =>
                  onChange((current) => ({
                    ...current,
                    booksSection: {
                      ...current.booksSection,
                      books: current.booksSection.books.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, title } : item,
                      ),
                    },
                  }))
                }
              />
            </div>
          ))}
        </div>
        {isEditing && data.booksSection.books.length < 8 ? (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() =>
                onChange((current) => ({
                  ...current,
                  booksSection: {
                    ...current.booksSection,
                    books: [
                      ...current.booksSection.books,
                      emptyAuthorSiteShopBook(),
                    ],
                  },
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
    </div>
  );
}

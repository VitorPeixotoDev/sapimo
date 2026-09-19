"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  EditableLink,
  ImageSlot,
  InlineText,
} from "@/components/author-site/inline-edit";
import { NavChips } from "@/components/author-site/nav-chips";
import {
  emptyAuthorSiteBook,
  isDarkAuthorTheme,
  authorSiteInkHex,
  type AuthorPageData,
} from "@/lib/author-site/page-data";
import {
  authorSiteContrastVars,
  MOBILE_ON_DARK,
  MOBILE_PAGE_FG,
} from "@/lib/author-site/contrast";
import { cn } from "@/lib/utils";

export function TemplateEditorialClassico({
  data,
  isEditing,
  onChange,
}: {
  data: AuthorPageData;
  isEditing: boolean;
  onChange: (patch: (current: AuthorPageData) => AuthorPageData) => void;
}) {
  const darkHover = "hover:bg-white/10";
  const lightHover = isDarkAuthorTheme(data.theme)
    ? "hover:bg-white/10"
    : "hover:bg-black/5";
  const serif = {
    fontFamily: 'var(--font-eb-garamond), "Palatino Linotype", Palatino, serif',
    ...authorSiteContrastVars(
      data.theme,
      authorSiteInkHex(data.textColorId),
    ),
  };

  return (
    <div
      id="topo"
      className={cn(
        "min-h-screen scroll-smooth pb-20",
        data.theme.bgColor,
        data.theme.fontFamily,
        MOBILE_PAGE_FG,
      )}
      style={serif}
    >
      <header className="px-4 pt-10 pb-8 text-center md:pt-16 md:pb-10">
        <NavChips
          links={data.header.navLinks}
          isEditing={isEditing}
          onRemove={(index) =>
            onChange((current) => {
              const navLinks = current.header.navLinks.filter(
                (_, itemIndex) => itemIndex !== index,
              );
              return {
                ...current,
                header: { ...current.header, navLinks },
                navbar: { ...current.navbar, links: navLinks },
              };
            })
          }
          className="mb-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[10px] tracking-[0.22em] text-current/55 uppercase md:text-[11px]"
          itemClassName="hover:text-current"
          deleteClassName="text-current/40 hover:text-current"
        />
        <InlineText
          as="p"
          value={data.header.tagline}
          isEditing={isEditing}
          singleLine
          hoverClass={lightHover}
          className="mb-4 text-sm tracking-widest text-current/60 uppercase"
          onChange={(tagline) =>
            onChange((current) => ({
              ...current,
              header: { ...current.header, tagline },
            }))
          }
        />
        <InlineText
          as="h1"
          value={data.header.authorName}
          isEditing={isEditing}
          singleLine
          hoverClass={lightHover}
          className={cn(
            "text-5xl font-bold tracking-widest md:text-7xl",
            MOBILE_PAGE_FG,
          )}
          onChange={(authorName) =>
            onChange((current) => ({
              ...current,
              header: { ...current.header, authorName },
            }))
          }
        />
      </header>

      <section
        id="destaque"
        className="relative mt-6 flex w-full scroll-mt-20 flex-col items-center md:mt-10"
      >
        <div
          className={cn(
            "absolute top-24 z-0 h-48 w-full md:h-64",
            data.theme.darkColor,
          )}
        />
        <div className="relative z-10 mt-8 flex w-full max-w-4xl flex-col items-center justify-center gap-8 px-4 md:mt-8 md:flex-row md:gap-16">
          <ImageSlot
            src={data.hero.bookCover}
            alt={data.hero.bookTitle}
            isEditing={isEditing}
            preset="cover"
            fallback={data.hero.bookTitle.slice(0, 1).toUpperCase() || "L"}
            className="aspect-2/3 w-48 shrink-0 shadow-2xl transition hover:scale-105 md:w-64"
            imageClassName="border border-gray-700/20"
            onChange={(bookCover) =>
              onChange((current) => ({
                ...current,
                hero: { ...current.hero, bookCover },
              }))
            }
          />
          <div
            data-ink="dark"
            className={cn("mt-10 text-center text-white md:mt-16", MOBILE_ON_DARK)}
          >
            <InlineText
              as="h2"
              value={data.hero.bookTitle}
              isEditing={isEditing}
              singleLine
              hoverClass={darkHover}
              className="mb-2 text-3xl font-bold"
              onChange={(bookTitle) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, bookTitle },
                }))
              }
            />
            <InlineText
              as="p"
              value={data.hero.accolade}
              isEditing={isEditing}
              singleLine
              hoverClass={darkHover}
              className="mb-1 text-sm tracking-widest uppercase"
              onChange={(accolade) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, accolade },
                }))
              }
            />
            <InlineText
              as="p"
              value={data.hero.status}
              isEditing={isEditing}
              singleLine
              hoverClass={darkHover}
              className="mb-6 text-sm italic"
              onChange={(status) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, status },
                }))
              }
            />
            <EditableLink
              href={data.hero.buyLink}
              isEditing={isEditing}
              onChange={(buyLink) =>
                onChange((current) => ({
                  ...current,
                  hero: { ...current.hero, buyLink },
                }))
              }
              className="inline-block border border-white px-6 py-2 text-sm tracking-widest uppercase transition hover:bg-white hover:text-black"
            >
              Compre Agora
            </EditableLink>
          </div>
        </div>
      </section>

      <section
        id="historia"
        className="mx-auto mt-28 flex max-w-6xl scroll-mt-20 flex-col md:mt-32 md:flex-row md:items-stretch"
      >
        <div className="h-[70svh] w-full md:h-auto md:min-h-96 md:w-1/2">
          <ImageSlot
            src={data.about.image}
            alt={data.header.authorName}
            isEditing={isEditing}
            grayscale
            fallback={data.header.authorName.slice(0, 1).toUpperCase() || "A"}
            className="h-full min-h-96 w-full"
            imageClassName="h-full min-h-96 object-cover object-top"
            onChange={(image) =>
              onChange((current) => ({
                ...current,
                about: { ...current.about, image },
              }))
            }
          />
        </div>
        <div
          data-ink="dark"
          className={cn(
            "flex flex-col justify-center p-12 text-white md:w-1/2 md:p-24",
            data.theme.darkColor,
            MOBILE_ON_DARK,
          )}
        >
          <InlineText
            as="h3"
            value={data.about.title}
            isEditing={isEditing}
            singleLine
            hoverClass={darkHover}
            className="mb-8 text-2xl font-bold tracking-widest uppercase"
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
            hoverClass={darkHover}
            className="text-sm leading-relaxed whitespace-pre-wrap opacity-90"
            onChange={(text) =>
              onChange((current) => ({
                ...current,
                about: { ...current.about, text },
              }))
            }
          />
        </div>
      </section>

      <section id="livros" className="mx-auto mt-24 max-w-5xl scroll-mt-20 px-4 text-center">
        <h3
          className={cn(
            "mb-16 text-2xl font-bold tracking-widest uppercase",
            MOBILE_PAGE_FG,
          )}
        >
          Meus Livros
        </h3>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
          {data.books.map((book, index) => (
            <div key={`${book.title}-${index}`} className="relative flex flex-col items-center">
              {isEditing && data.books.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Remover ${book.title}`}
                  onClick={() =>
                    onChange((current) => ({
                      ...current,
                      books: current.books.filter((_, item) => item !== index),
                    }))
                  }
                  className="absolute -top-3 -right-3 z-10 inline-flex size-8 items-center justify-center rounded-full border border-black/10 bg-white text-[#2b2b2b] shadow-sm"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
              <ImageSlot
                src={book.cover}
                alt={book.title}
                isEditing={isEditing}
                preset="cover"
                fallback={book.title.slice(0, 1).toUpperCase() || "L"}
                className="mb-6 aspect-2/3 w-48 shadow-lg"
                onChange={(cover) =>
                  onChange((current) => ({
                    ...current,
                    books: current.books.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, cover } : item,
                    ),
                  }))
                }
              />
              <InlineText
                as="h4"
                value={book.title}
                isEditing={isEditing}
                singleLine
                hoverClass={lightHover}
                className="mb-4 text-lg font-bold"
                onChange={(title) =>
                  onChange((current) => ({
                    ...current,
                    books: current.books.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, title } : item,
                    ),
                  }))
                }
              />
              <EditableLink
                href={book.link}
                isEditing={isEditing}
                onChange={(link) =>
                  onChange((current) => ({
                    ...current,
                    books: current.books.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, link } : item,
                    ),
                  }))
                }
                className="border border-gray-900 px-4 py-1 text-xs tracking-widest uppercase transition hover:bg-gray-900 hover:text-white"
              >
                Mais Info
              </EditableLink>
            </div>
          ))}
        </div>
        {isEditing && data.books.length < 6 ? (
          <button
            type="button"
            onClick={() =>
              onChange((current) => ({
                ...current,
                books: [...current.books, emptyAuthorSiteBook()],
              }))
            }
            className="mt-12 inline-flex items-center gap-2 border border-dashed border-gray-900/40 px-4 py-2 text-xs tracking-widest uppercase"
          >
            <Plus className="size-3.5" />
            Adicionar livro
          </button>
        ) : null}
      </section>

      <section
        id="imprensa"
        data-ink="dark"
        className={cn(
          "relative mt-24 scroll-mt-20 overflow-hidden px-4 py-24 text-white",
          data.theme.darkColor,
          MOBILE_ON_DARK,
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.28) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <h3 className="mb-12 text-xl font-bold tracking-widest uppercase">
            Na Imprensa
          </h3>
          <div className="relative border border-white/30 p-12 md:p-16">
            <InlineText
              as="p"
              value={data.press.quote}
              isEditing={isEditing}
              hoverClass={darkHover}
              className="mb-8 text-xl leading-relaxed italic md:text-2xl"
              onChange={(quote) =>
                onChange((current) => ({
                  ...current,
                  press: { ...current.press, quote },
                }))
              }
            />
            <InlineText
              as="p"
              value={data.press.author}
              isEditing={isEditing}
              singleLine
              hoverClass={darkHover}
              className="text-sm font-bold tracking-widest uppercase"
              onChange={(author) =>
                onChange((current) => ({
                  ...current,
                  press: { ...current.press, author },
                }))
              }
            />
            <InlineText
              as="p"
              value={data.press.vehicle}
              isEditing={isEditing}
              singleLine
              hoverClass={darkHover}
              className="text-xs opacity-70"
              onChange={(vehicle) =>
                onChange((current) => ({
                  ...current,
                  press: { ...current.press, vehicle },
                }))
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}

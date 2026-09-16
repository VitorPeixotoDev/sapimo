"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  BookMarked,
  BookOpen,
  Compass,
  Search,
  type LucideIcon,
} from "lucide-react";
import {
  AuthorGrid,
  EmptyShelf,
} from "@/components/dashboard/library-author-grid";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import { TastingFeed } from "@/components/dashboard/tasting-feed";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import type { AuthUser } from "@/lib/auth/types";
import type { LibraryAuthor } from "@/lib/dashboard/library";
import { normalizeSearch, searchCatalogAuthors } from "@/lib/onboarding/authors";
import type { LiteraryPreferences } from "@/lib/onboarding";
import type { TastingListItem } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "degustacao", label: "Degustação", icon: BookOpen },
  { id: "cabeceira", label: "Cabeceira", icon: BookMarked },
  { id: "descoberta", label: "Descoberta", icon: Compass },
  { id: "busca", label: "Busca", icon: Search },
] as const;

type BibliotecaTab = (typeof TABS)[number]["id"];

export function BibliotecaMobile({
  user,
  preferences,
  tastings,
  savedTastings,
  favorites,
  discover,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  tastings: TastingListItem[];
  savedTastings: TastingListItem[];
  favorites: LibraryAuthor[];
  discover: LibraryAuthor[];
}) {
  const [tab, setTab] = useState<BibliotecaTab>("degustacao");
  const searchRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tab !== "busca") return;
    searchRef.current?.focus();
  }, [tab]);

  function selectTab(next: BibliotecaTab) {
    setTab(next);
    rootRef.current?.parentElement?.scrollTo({ top: 0 });
  }

  return (
    <div ref={rootRef} className="flex flex-col md:hidden">
      <header className="sticky top-0 z-20 flex justify-end bg-white/45 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg">
        <ProfileEditor
          user={user}
          preferences={preferences}
          variant="avatar"
        />
      </header>

      <div className="flex flex-col px-4">
        {tab === "degustacao" ? (
          <div className="flex flex-col gap-8">
            <TastingFeed items={tastings} reader={preferences} compact />
            {savedTastings.length > 0 ? (
              <TastingShelf
                items={savedTastings}
                compact
                kicker="Salvos"
                emptyTitle="Nenhum texto salvo"
                emptyBody="Toque no marcador de um trecho em degustação para guardá-lo aqui."
              />
            ) : null}
          </div>
        ) : null}

        {tab === "cabeceira" ? (
          favorites.length === 0 ? (
            <EmptyShelf />
          ) : (
            <AuthorGrid
              heading="Cabeceira"
              authors={favorites}
              featured
            />
          )
        ) : null}

        {tab === "descoberta" ? (
          discover.length > 0 ? (
            <AuthorGrid heading="Descoberta" authors={discover} />
          ) : (
            <EmptyDiscover />
          )
        ) : null}

        {tab === "busca" ? (
          <BibliotecaSearch
            inputRef={searchRef}
            tastings={tastings}
            savedTastings={savedTastings}
            favorites={favorites}
            discover={discover}
          />
        ) : null}

        <div
          aria-hidden
          className="h-[calc(8.5rem+env(safe-area-inset-bottom))] w-full shrink-0"
        />
      </div>

      <nav
        aria-label="Seções da biblioteca"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <ul className="pointer-events-auto inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/60 bg-white/90 p-1.5 shadow-[0_8px_24px_rgba(35,36,33,0.08)] backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((item) => (
            <li key={item.id} className="shrink-0">
              <TabButton
                icon={item.icon}
                label={item.label}
                active={tab === item.id}
                onSelect={() => selectTab(item.id)}
              />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function TabButton({
  icon: Icon,
  label,
  active,
  onSelect,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center rounded-full transition-colors",
        active
          ? "gap-2 bg-ink/8 px-4 py-2.5 text-ink"
          : "px-3.5 py-2.5 text-ink/35 hover:text-ink/60 active:bg-ink/5",
      )}
    >
      <Icon
        className={cn("size-5 shrink-0", active && "fill-current")}
        strokeWidth={active ? 1.8 : 1.7}
        aria-hidden
      />
      {active ? (
        <span className="text-[13px] font-medium tracking-tight whitespace-nowrap">
          {label}
        </span>
      ) : null}
    </button>
  );
}

function BibliotecaSearch({
  inputRef,
  tastings,
  savedTastings,
  favorites,
  discover,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  tastings: TastingListItem[];
  savedTastings: TastingListItem[];
  favorites: LibraryAuthor[];
  discover: LibraryAuthor[];
}) {
  const [query, setQuery] = useState("");
  const needle = normalizeSearch(query);

  const tastingResults = useMemo(() => {
    if (!needle) return [];
    const seen = new Set<string>();
    return [...tastings, ...savedTastings].filter((item) => {
      if (seen.has(item.chapterId)) return false;
      seen.add(item.chapterId);
      return tastingMatches(item, needle);
    });
  }, [needle, savedTastings, tastings]);

  const authorResults = useMemo(() => {
    if (!needle) return [];
    const shelf = [...favorites, ...discover].filter((author) =>
      authorMatches(author, needle),
    );
    const names = new Set(shelf.map((author) => normalizeSearch(author.name)));
    const catalog = searchCatalogAuthors(query, 8)
      .filter((author) => !names.has(normalizeSearch(author.name)))
      .map((author) => ({
        name: author.name,
        category: author.category,
        tags: author.tags,
      }));
    return [...shelf, ...catalog];
  }, [discover, favorites, needle, query]);

  const empty = needle.length > 0 && tastingResults.length === 0 && authorResults.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/55" />
        <input
          ref={inputRef}
          id="biblioteca-busca"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Textos, autores ou gêneros"
          autoComplete="off"
          className="w-full rounded-2xl border border-white/50 bg-white/70 py-3 pr-4 pl-11 text-sm text-ink shadow-sm shadow-black/5 outline-none backdrop-blur-md placeholder:text-ink/40 focus:border-ink/25 focus:ring-1 focus:ring-ink/15"
        />
      </div>

      {!needle ? (
        <p className="text-sm leading-relaxed text-ink/65">
          Busque um trecho, um autor da estante ou um nome do catálogo.
        </p>
      ) : null}

      {empty ? (
        <p className="text-sm leading-relaxed text-ink/65">
          Nada encontrado para “{query.trim()}”.
        </p>
      ) : null}

      {tastingResults.length > 0 ? (
        <TastingShelf items={tastingResults} compact kicker="Trechos" />
      ) : null}

      {authorResults.length > 0 ? (
        <AuthorGrid heading="Autores" authors={authorResults} />
      ) : null}
    </div>
  );
}

function tastingMatches(item: TastingListItem, needle: string) {
  return normalizeSearch(
    [item.bookTitle, item.chapterTitle, item.authorName, item.excerpt].join(" "),
  ).includes(needle);
}

function authorMatches(author: LibraryAuthor, needle: string) {
  return normalizeSearch(
    [author.name, author.category, ...author.tags].join(" "),
  ).includes(needle);
}

function EmptyDiscover() {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/50 px-6 py-20 text-center shadow-sm shadow-black/5 backdrop-blur-md">
      <Compass className="size-8 text-ink/35" strokeWidth={1.4} />
      <p className="mt-4 text-base font-medium text-ink">Nada para descobrir ainda</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink/65">
        Quando houver autores próximos da sua cabeceira, eles aparecem aqui.
      </p>
    </div>
  );
}

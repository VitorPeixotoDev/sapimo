"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Plus, Search, X } from "lucide-react";
import {
  findCatalogAuthor,
  searchCatalogAuthors,
  type CatalogAuthor,
} from "@/lib/onboarding/authors";
import { MAX_AUTHORS } from "@/lib/onboarding/options";
import { cn } from "@/lib/utils";

function hasAuthor(authors: string[], name: string) {
  return authors.some(
    (author) => author.toLowerCase() === name.trim().toLowerCase(),
  );
}

export function AuthorSearch({
  authors,
  onAuthorsChange,
  customDetail = "Confirmar busca e incluir no onboarding",
}: {
  authors: string[];
  onAuthorsChange: (authors: string[]) => void;
  customDetail?: string;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);

  const matches = useMemo(
    () =>
      searchCatalogAuthors(query).filter((author) => !hasAuthor(authors, author.name)),
    [authors, query],
  );

  const trimmed = query.trim();
  const exactMatch = trimmed ? findCatalogAuthor(trimmed) : undefined;
  const canAddCustom =
    trimmed.length > 1 &&
    matches.length === 0 &&
    !exactMatch &&
    !hasAuthor(authors, trimmed);

  const suggestions = canAddCustom
    ? [...matches, { custom: trimmed }]
    : matches;

  useEffect(() => {
    setHighlight(0);
  }, [query, open]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function addAuthor(name: string) {
    const next = name.trim().slice(0, 80);
    if (!next || hasAuthor(authors, next) || authors.length >= MAX_AUTHORS) {
      setQuery("");
      setOpen(false);
      return;
    }

    onAuthorsChange([...authors, next]);
    setQuery("");
    setOpen(false);
  }

  function confirmCurrent() {
    if (suggestions.length === 0) return;

    const selected = suggestions[Math.min(highlight, suggestions.length - 1)];
    if ("custom" in selected) {
      addAuthor(selected.custom);
      return;
    }

    addAuthor(selected.name);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlight((current) =>
        suggestions.length === 0 ? 0 : (current + 1) % suggestions.length,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setHighlight((current) =>
        suggestions.length === 0
          ? 0
          : (current - 1 + suggestions.length) % suggestions.length,
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (open && suggestions.length > 0) {
        confirmCurrent();
        return;
      }
      if (trimmed) addAuthor(exactMatch?.name ?? trimmed);
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="flex flex-col gap-4">
      <div className="relative">
        <label className="sr-only" htmlFor="author-search">
          Buscar autores de cabeceira
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/55" />
        <input
          id="author-search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (authors.length < MAX_AUTHORS) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="García Márquez, Roth, Coetzee…"
          autoComplete="off"
          disabled={authors.length >= MAX_AUTHORS}
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          className="h-14 w-full rounded-3xl border border-white/50 bg-white/50 pr-4 pl-11 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md outline-none placeholder:text-ink/45 focus:bg-white/70 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {open && trimmed && authors.length < MAX_AUTHORS && (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-3xl border border-white/50 bg-white/70 p-2 shadow-xl shadow-black/5 backdrop-blur-lg"
          >
            {suggestions.length === 0 ? (
              <li className="px-3 py-3 text-sm text-ink/55">
                Nenhum autor encontrado. Continue digitando para adicionar.
              </li>
            ) : (
              suggestions.map((item, index) => {
                const active = index === highlight;

                if ("custom" in item) {
                  return (
                    <li key={`custom-${item.custom}`} role="option" aria-selected={active}>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setHighlight(index)}
                        onClick={() => addAuthor(item.custom)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition",
                          active ? "bg-white/90" : "hover:bg-white/60",
                        )}
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/50 text-ink">
                          <Plus className="size-3.5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">
                            Adicionar “{item.custom}”
                          </span>
                          <span className="block text-xs text-ink/55">
                            {customDetail}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                }

                return (
                  <AuthorOption
                    key={item.id}
                    author={item}
                    active={active}
                    onHighlight={() => setHighlight(index)}
                    onSelect={() => addAuthor(item.name)}
                  />
                );
              })
            )}
          </ul>
        )}
      </div>

      <p className="text-sm text-ink/50">
        {authors.length >= MAX_AUTHORS
          ? "Limite de 5 autores atingido."
          : authors.length > 0
            ? `${authors.length} de ${MAX_AUTHORS} autores`
            : "Digite um nome e confirme para criar uma tag."}
      </p>

      {authors.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {authors.map((author) => (
            <li key={author}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/50 bg-white/50 px-3 py-1.5 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md">
                {author}
                <button
                  type="button"
                  onClick={() =>
                    onAuthorsChange(authors.filter((item) => item !== author))
                  }
                  className="rounded-full text-ink/45 transition hover:text-ink"
                  aria-label={`Remover ${author}`}
                >
                  <X className="size-3.5" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AuthorOption({
  author,
  active,
  onHighlight,
  onSelect,
}: {
  author: CatalogAuthor;
  active: boolean;
  onHighlight: () => void;
  onSelect: () => void;
}) {
  return (
    <li role="option" aria-selected={active}>
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onMouseEnter={onHighlight}
        onClick={onSelect}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition",
          active ? "bg-white/90" : "hover:bg-white/60",
        )}
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-ink">
            {author.name}
          </span>
          <span className="block truncate text-xs text-ink/55">
            {author.category}
            {author.tags[0] ? ` · ${author.tags[0]}` : ""}
          </span>
        </span>
        <span className="rounded-full border border-white/60 bg-white/50 px-2 py-0.5 text-[10px] tracking-[0.14em] text-ink/60 uppercase">
          tag
        </span>
      </button>
    </li>
  );
}

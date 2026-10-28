"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { X } from "lucide-react";
import {
  categoryLabelError,
  categoryLabelKey,
  CUSTOM_CATEGORY_GROUP,
  normalizeCategoryLabel,
} from "@/lib/communities/categories";
import {
  COMMUNITY_CATEGORY_LABEL_MAX,
  COMMUNITY_CATEGORY_MAX,
} from "@/lib/communities/limits";
import type { CommunityCategoryInput, CommunityCategoryRef } from "@/lib/communities/types";
import { searchCommunityCategories } from "@/src/actions/communities";
import { cn } from "@/lib/utils";

export function CategoryPicker({
  value,
  onChange,
}: {
  value: CommunityCategoryInput[];
  onChange: (next: CommunityCategoryInput[]) => void;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<CommunityCategoryRef[]>([]);
  const [active, setActive] = useState(0);

  const load = useDebouncedCallback((term: string) => {
    const ticket = ++request.current;
    void searchCommunityCategories(term).then((result) => {
      if (ticket !== request.current || !result.ok) return;
      setSuggestions(result.categories);
      setActive(0);
    });
  }, 180);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const selectedKeys = new Set(
    value.map((category) => categoryLabelKey(normalizeCategoryLabel(category.label))),
  );
  const visible = suggestions.filter(
    (category) => !selectedKeys.has(categoryLabelKey(category.label)),
  );
  const draft = normalizeCategoryLabel(query);
  const draftKey = categoryLabelKey(draft);
  const canCreate =
    value.length < COMMUNITY_CATEGORY_MAX &&
    !categoryLabelError(draft) &&
    !selectedKeys.has(draftKey) &&
    !visible.some((category) => categoryLabelKey(category.label) === draftKey);
  const options = canCreate ? visible.length + 1 : visible.length;
  const atLimit = value.length >= COMMUNITY_CATEGORY_MAX;

  function add(category: CommunityCategoryInput) {
    if (value.length >= COMMUNITY_CATEGORY_MAX) return;
    const key = categoryLabelKey(normalizeCategoryLabel(category.label));
    if (selectedKeys.has(key)) return;
    onChange([...value, category]);
    setQuery("");
    setOpen(false);
    load("");
  }

  function choose(index: number) {
    if (index < visible.length) {
      const category = visible[index];
      if (!category) return;
      add({ id: category.id, label: category.label });
      return;
    }
    if (canCreate) add({ id: null, label: draft });
  }

  return (
    <div ref={rootRef} className="mt-5">
      <label className="block text-sm font-medium text-ink" htmlFor="community-categories">
        Categorias
      </label>
      <p className="mt-1 text-xs text-ink/45">De 1 a 3. Busque uma existente ou crie uma nova.</p>
      {value.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {value.map((category) => (
            <li key={category.id ?? categoryLabelKey(category.label)}>
              <button
                type="button"
                onClick={() =>
                  onChange(value.filter((item) => item !== category))
                }
                className="inline-flex items-center gap-1 rounded-full bg-ink/5 py-1 pr-2 pl-2.5 text-xs font-medium text-ink"
              >
                {category.label}
                <X className="size-3 text-ink/50" />
                <span className="sr-only">Remover {category.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {atLimit ? (
        <p className="mt-3 text-xs text-ink/45">Esta comunidade já tem 3 categorias.</p>
      ) : (
        <div className="relative mt-3">
          <input
            id="community-categories"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            value={query}
            maxLength={COMMUNITY_CATEGORY_LABEL_MAX}
            placeholder="Buscar categorias"
            onFocus={() => {
              setOpen(true);
              load(query);
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              load(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setOpen(true);
                setActive((current) => (options === 0 ? 0 : (current + 1) % options));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((current) => (options === 0 ? 0 : (current - 1 + options) % options));
              } else if (event.key === "Enter") {
                event.preventDefault();
                if (open && options > 0) choose(active);
              } else if (event.key === "Escape") {
                setOpen(false);
              }
            }}
            className="h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-sm text-ink outline-none"
          />
          {open && options > 0 ? (
            <ul
              id={listId}
              role="listbox"
              className="absolute z-10 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-ink/10 bg-white p-1 shadow-lg shadow-black/10"
            >
              {visible.map((category, index) => (
                <li key={category.id} role="option" aria-selected={active === index}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => add({ id: category.id, label: category.label })}
                    className={cn(
                      "flex w-full items-baseline justify-between gap-3 rounded-xl px-3 py-2 text-left",
                      active === index ? "bg-ink/5" : "",
                    )}
                  >
                    <span className="text-sm text-ink">{category.label}</span>
                    <span className="shrink-0 text-[11px] text-ink/40">{category.group}</span>
                  </button>
                </li>
              ))}
              {canCreate ? (
                <li role="option" aria-selected={active === visible.length}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(visible.length)}
                    onClick={() => add({ id: null, label: draft })}
                    className={cn(
                      "flex w-full items-baseline justify-between gap-3 rounded-xl px-3 py-2 text-left",
                      active === visible.length ? "bg-ink/5" : "",
                    )}
                  >
                    <span className="text-sm text-ink">Criar “{draft}”</span>
                    <span className="shrink-0 text-[11px] text-ink/40">{CUSTOM_CATEGORY_GROUP}</span>
                  </button>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}

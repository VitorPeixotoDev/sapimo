"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { normalizeSearch } from "@/lib/onboarding/authors";
import { buildTastingGroups } from "@/lib/tasting/categorize";
import {
  applyTastingFilter,
  TASTING_FILTERS,
  type TastingFilter,
} from "@/lib/tasting/filters";
import type { TastingListItem } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

export function TastingFeed({
  items,
  reader,
  compact = false,
}: {
  items: TastingListItem[];
  reader: LiteraryPreferences;
  compact?: boolean;
}) {
  const [filter, setFilter] = useState<TastingFilter>("recommended");
  const [query, setQuery] = useState("");
  const needle = normalizeSearch(query);
  const filtered = useMemo(() => {
    const ranked = applyTastingFilter(items, reader, filter);
    if (!needle) return ranked;
    return ranked.filter((item) => tastingQueryMatches(item, needle));
  }, [filter, items, needle, reader]);
  const groups = useMemo(
    () =>
      buildTastingGroups(filtered, reader, {
        catalog: items,
        includeVacant: !needle && filter === "recommended",
      }),
    [filtered, filter, items, needle, reader],
  );
  const empty = groups.length === 0 ? emptyFeedCopy(needle, filter, query) : null;

  return (
    <div
      className={cn(
        "flex w-full min-w-0 max-w-full flex-col md:overflow-x-clip",
        compact ? "gap-8" : "gap-12",
      )}
    >
      <div className="min-w-0">
        {compact ? null : (
          <>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Disponíveis para degustação
            </p>
            <h2 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
              Trechos para ler agora
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
              As categorias e as estruturas de quando um autor começa um texto.
              Em cada fileira, o mais recente fica à esquerda.
            </p>
          </>
        )}
        <label className={cn("relative block min-w-0", compact ? "mt-0" : "mt-5")}>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/45" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por autor, @usuário ou título"
            aria-label="Buscar por autor, @usuário ou título"
            autoComplete="off"
            className="w-full rounded-2xl border border-white/50 bg-white/70 py-3 pr-4 pl-11 text-sm text-ink shadow-sm shadow-black/5 outline-none backdrop-blur-md placeholder:text-ink/40 focus:border-ink/25 focus:ring-1 focus:ring-ink/15"
          />
        </label>
        <div
          className={cn(
            "flex gap-2 overflow-x-auto scrollbar-none",
            compact ? "mt-4 -mx-4 px-4" : "mt-4",
          )}
        >
          {TASTING_FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={active}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-2 text-[13px] font-medium tracking-tight transition",
                  active
                    ? "bg-ink text-paper"
                    : "border border-white/50 bg-white/60 text-ink/70 hover:bg-white/80 hover:text-ink",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {empty ? (
        <TastingShelf
          items={[]}
          compact={compact}
          kicker={empty.kicker}
          title={empty.title}
          emptyTitle={empty.title}
          emptyBody={empty.body}
        />
      ) : (
        groups.map((group) => (
          <TastingShelf
            key={group.id}
            id={compact ? undefined : group.id}
            items={group.items}
            suggestions={group.suggestions}
            vacant={group.vacant}
            compact={compact}
            kicker={compact ? group.title : group.kicker}
            title={group.title}
            subtitle={group.subtitle}
          />
        ))
      )}
    </div>
  );
}

function tastingQueryMatches(item: TastingListItem, needle: string) {
  return normalizeSearch(
    [
      item.bookTitle,
      item.chapterTitle,
      item.authorName,
      item.authorUsername ? `@${item.authorUsername}` : "",
    ].join(" "),
  ).includes(needle);
}

function emptyFeedCopy(needle: string, filter: TastingFilter, query: string) {
  if (needle) {
    return {
      kicker: "Busca",
      title: "Nenhum texto encontrado",
      body: `Nada com esse autor ou título para “${query.trim()}”.`,
    };
  }

  if (filter === "recent") {
    return {
      kicker: "Último mês",
      title: "Nada compartilhado neste mês",
      body: "Só entram aqui degustações liberadas há no máximo 30 dias.",
    };
  }

  const label = TASTING_FILTERS.find((item) => item.id === filter)?.label ?? "Filtro";
  return {
    kicker: label,
    title: "Nenhum texto neste filtro",
    body: "Troque o filtro ou a busca para ver outras degustações.",
  };
}

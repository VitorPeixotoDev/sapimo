"use client";

import { useMemo, useState } from "react";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import type { LiteraryPreferences } from "@/lib/onboarding";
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
  const filtered = useMemo(
    () => applyTastingFilter(items, reader, filter),
    [filter, items, reader],
  );
  const groups = useMemo(
    () => buildTastingGroups(filtered, reader),
    [filtered, reader],
  );

  const emptyRecent = filter === "recent" && filtered.length === 0 && items.length > 0;

  return (
    <div className={compact ? "flex flex-col gap-8" : "flex flex-col gap-12"}>
      <div>
        {compact ? null : (
          <>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Disponíveis para degustação
            </p>
            <h2 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
              Trechos para ler agora
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
              Romance e conto pela forma do texto. Depois, o cruzamento das
              cabeceiras e as categorias em que autor e leitor se encontram.
            </p>
          </>
        )}
        <div
          className={cn(
            "flex gap-2 overflow-x-auto scrollbar-none",
            compact ? "mt-6 -mx-4 px-4" : "mt-5",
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

      {items.length === 0 ? (
        <TastingShelf
          items={items}
          compact={compact}
          kicker={compact ? "" : "Disponíveis para degustação"}
        />
      ) : emptyRecent ? (
        <TastingShelf
          items={[]}
          compact={compact}
          kicker={compact ? "Recentes" : "Último mês"}
          title="Nada compartilhado neste mês"
          emptyTitle="Nada compartilhado neste mês"
          emptyBody="Só entram aqui degustações liberadas há no máximo 30 dias."
        />
      ) : (
        groups.map((group) => (
          <TastingShelf
            key={group.id}
            id={compact ? undefined : group.id}
            items={group.items}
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

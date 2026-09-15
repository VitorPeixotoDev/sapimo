import { BookOpen } from "lucide-react";
import { SectionFrame } from "@/components/dashboard/section-frame";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import {
  buildLibraryShelf,
  type LibraryAuthor,
} from "@/lib/dashboard/library";
import type { LiteraryPreferences } from "@/lib/onboarding";
import type { TastingListItem } from "@/lib/tasting/types";
import { cn } from "@/lib/utils";

export function BibliotecaPanel({
  preferences,
  tastings,
}: {
  preferences: LiteraryPreferences;
  tastings: TastingListItem[];
}) {
  const { favorites, discover } = buildLibraryShelf(preferences.favoriteAuthors);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TastingShelf items={tastings} />
      <SectionFrame
        kicker="Biblioteca"
        title="Sua estante, no ritmo que você escolheu"
        subtitle="Os autores de cabeceira ficam à frente. Em volta, descobertas com o mesmo universo."
      >
        {preferences.favoriteGenres.length > 0 ? (
          <ul className="mb-8 flex flex-wrap gap-2">
            {preferences.favoriteGenres.map((genre) => (
              <li
                key={genre}
                className="inline-flex rounded-full border border-white/50 bg-white/50 px-3 py-1.5 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md"
              >
                {genre}
              </li>
            ))}
          </ul>
        ) : null}

        {favorites.length === 0 ? (
          <EmptyShelf />
        ) : (
          <div className="flex flex-col gap-10">
            <AuthorGrid heading="Cabeceira" authors={favorites} featured />
            {discover.length > 0 ? (
              <AuthorGrid heading="Para descobrir" authors={discover} />
            ) : null}
          </div>
        )}
      </SectionFrame>
    </div>
  );
}

function AuthorGrid({
  heading,
  authors,
  featured = false,
}: {
  heading: string;
  authors: LibraryAuthor[];
  featured?: boolean;
}) {
  return (
    <section>
      <p className="mb-3 text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
        {heading}
      </p>
      <ul
        className={cn(
          "grid gap-3",
          featured ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3",
        )}
      >
        {authors.map((author) => (
          <li key={author.name}>
            <article
              className={cn(
                "flex h-full flex-col rounded-3xl border p-5 shadow-sm shadow-black/5 backdrop-blur-md",
                featured
                  ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                  : "border-white/50 bg-white/50",
              )}
            >
              <span className="text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                {author.category}
              </span>
              <h2 className="mt-1.5 text-lg font-medium tracking-tight text-ink">
                {author.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                {author.tags.slice(0, 3).join(" · ")}
              </p>
              <span className="mt-5">
                <span
                  className={cn(
                    "block h-1 w-10 rounded-full",
                    featured ? "bg-ink" : "bg-ink/20",
                  )}
                />
              </span>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EmptyShelf() {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/50 px-6 py-20 text-center shadow-sm shadow-black/5 backdrop-blur-md">
      <BookOpen className="size-8 text-ink/35" strokeWidth={1.4} />
      <p className="mt-4 text-base font-medium text-ink">Estante ainda vazia</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink/65">
        Seus autores de cabeceira vão aparecer aqui assim que o onboarding for
        concluído.
      </p>
    </div>
  );
}

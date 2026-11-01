import { BookMarked } from "lucide-react";
import { BibliotecaMobile } from "@/components/dashboard/biblioteca-mobile";
import { AuthorGrid } from "@/components/dashboard/library-author-grid";
import { SectionFrame } from "@/components/dashboard/section-frame";
import { TastingFeed } from "@/components/dashboard/tasting-feed";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import { buildLibraryShelf } from "@/lib/dashboard/library";
import { uniqueSavedBooks } from "@/lib/library/books";
import type { LiteraryPreferences } from "@/lib/onboarding";
import type { TastingListItem } from "@/lib/tasting/types";

export function BibliotecaPanel({
  preferences,
  tastings,
  betaTastings,
  savedTastings,
}: {
  preferences: LiteraryPreferences;
  tastings: TastingListItem[];
  betaTastings: TastingListItem[];
  savedTastings: TastingListItem[];
}) {
  const { favorites, discover } = buildLibraryShelf(preferences.favoriteAuthors);
  const savedBooks = uniqueSavedBooks(savedTastings);
  const countLabel =
    savedBooks.length === 1
      ? "1 livro guardado"
      : `${savedBooks.length} livros guardados`;

  return (
    <>
      <div className="hidden min-h-0 w-full min-w-0 max-w-full flex-1 flex-col md:flex">
        <section id="biblioteca-degustacao" className="min-w-0 scroll-mt-6">
          <BetaTastingHighlight items={betaTastings} />
          <TastingFeed items={tastings} reader={preferences} />
        </section>
        <SectionFrame
          kicker="Biblioteca"
          title="Os livros que você guardou"
          subtitle={
            savedBooks.length === 0
              ? "Toque no marcador de um trecho em degustação para montar a sua estante."
              : "A sua estante particular. Toque na capa para continuar a leitura."
          }
        >
          {savedBooks.length > 0 ? (
            <p className="mb-8 inline-flex rounded-full border border-white/50 bg-white/50 px-3 py-1.5 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md">
              {countLabel}
            </p>
          ) : null}

          <div className="mb-28 flex flex-col gap-10">
            {savedBooks.length === 0 ? (
              <EmptyLibraryBooks />
            ) : (
              <TastingShelf
                id="biblioteca-estante"
                items={savedBooks}
                compact
                layout="grid"
                kicker=""
              />
            )}
            {discover.length > 0 ? (
              <AuthorGrid
                id="biblioteca-descobrir"
                heading="Para descobrir"
                authors={discover}
              />
            ) : null}
          </div>
        </SectionFrame>
      </div>
      <BibliotecaMobile
        preferences={preferences}
        tastings={tastings}
        betaTastings={betaTastings}
        savedTastings={savedTastings}
        favorites={favorites}
        discover={discover}
      />
    </>
  );
}

function BetaTastingHighlight({ items }: { items: TastingListItem[] }) {
  if (items.length === 0) return null;

  return (
    <div className="mb-10 rounded-3xl border border-ink/20 bg-white/80 p-4 shadow-sm shadow-black/5 ring-1 ring-ink/10">
      <TastingShelf
        id="degustacao-leitor-beta"
        items={items}
        compact
        kicker="Destaque"
        title="Leitor Beta"
        caption="Espaço exclusivo para leitores beta."
      />
    </div>
  );
}

function EmptyLibraryBooks() {
  return (
    <div
      id="biblioteca-estante"
      className="flex scroll-mt-6 flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/50 px-6 py-20 text-center shadow-sm shadow-black/5 backdrop-blur-md"
    >
      <BookMarked className="size-8 text-ink/35" strokeWidth={1.4} />
      <p className="mt-4 text-base font-medium text-ink">
        Nenhum livro na biblioteca
      </p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink/65">
        Toque no marcador de um trecho em degustação para guardar o livro aqui.
      </p>
    </div>
  );
}

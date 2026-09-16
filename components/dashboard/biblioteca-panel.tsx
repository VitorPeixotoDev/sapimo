import { BibliotecaMobile } from "@/components/dashboard/biblioteca-mobile";
import {
  AuthorGrid,
  EmptyShelf,
} from "@/components/dashboard/library-author-grid";
import { SectionFrame } from "@/components/dashboard/section-frame";
import { TastingFeed } from "@/components/dashboard/tasting-feed";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import type { AuthUser } from "@/lib/auth/types";
import { buildLibraryShelf } from "@/lib/dashboard/library";
import type { LiteraryPreferences } from "@/lib/onboarding";
import type { TastingListItem } from "@/lib/tasting/types";

export function BibliotecaPanel({
  user,
  preferences,
  tastings,
  savedTastings,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  tastings: TastingListItem[];
  savedTastings: TastingListItem[];
}) {
  const { favorites, discover } = buildLibraryShelf(preferences.favoriteAuthors);

  return (
    <>
      <div className="hidden min-h-0 flex-1 flex-col md:flex">
        <section id="biblioteca-degustacao" className="scroll-mt-6">
          <TastingFeed items={tastings} reader={preferences} />
        </section>
        {savedTastings.length > 0 ? (
          <TastingShelf
            id="biblioteca-salvos"
            items={savedTastings}
            kicker="Sua estante"
            title="Textos salvos na biblioteca"
            subtitle="Os trechos que você guardou para ler com calma."
            emptyTitle="Nenhum texto salvo"
            emptyBody="Toque no marcador de um trecho em degustação para guardá-lo aqui."
          />
        ) : null}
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
            <EmptyShelf id="biblioteca-estante" />
          ) : (
            <div className="flex flex-col gap-10">
              <AuthorGrid
                id="biblioteca-cabeceira"
                heading="Cabeceira"
                authors={favorites}
                featured
              />
              {discover.length > 0 ? (
                <AuthorGrid
                  id="biblioteca-descobrir"
                  heading="Para descobrir"
                  authors={discover}
                  className="mb-28"
                />
              ) : null}
            </div>
          )}
        </SectionFrame>
      </div>
      <BibliotecaMobile
        user={user}
        preferences={preferences}
        tastings={tastings}
        savedTastings={savedTastings}
        favorites={favorites}
        discover={discover}
      />
    </>
  );
}

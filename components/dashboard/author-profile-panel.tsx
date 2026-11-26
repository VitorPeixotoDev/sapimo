import { AuthorCategoryChips } from "@/components/dashboard/author-category-chips";
import { AuthorReaderPresence } from "@/components/dashboard/author-reader-presence";
import { BetaReaderInvite } from "@/components/dashboard/beta-reader-invite";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import { BackToTop } from "@/components/communities/back-to-top";
import {
  ProfileBackButton,
  RestoreProfileScroll,
} from "@/components/navigation/return-place";
import type { PublicAuthor } from "@/lib/authors/dal";
import type { BetaReaderCardState } from "@/lib/beta-reader/dal";
import type { AuthorReaderPresence as AuthorReaderPresenceData } from "@/lib/authors/presence";
import { cn } from "@/lib/utils";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { GENRE_OPTIONS, ROLE_OPTIONS } from "@/lib/onboarding/options";
import { authorCategoryShelves } from "@/lib/tasting/categorize";

export function AuthorProfilePanel({
  author,
  presence,
  betaReader,
}: {
  author: PublicAuthor;
  presence: AuthorReaderPresenceData;
  betaReader: BetaReaderCardState;
}) {
  const role = ROLE_OPTIONS.find((option) => option.value === author.primaryRole);
  const genres = author.favoriteGenres
    .map((value) => GENRE_OPTIONS.find((option) => option.value === value)?.label ?? value)
    .filter(Boolean);
  const initial = author.name.slice(0, 1).toUpperCase() || "A";
  const hasPresence = Boolean(
    presence.site || presence.club || presence.community,
  );
  const categories = authorCategoryShelves(author.tastings);

  return (
    <div className="w-full min-w-0">
      <div className="px-4 md:px-0">
        <RestoreProfileScroll />
        <ProfileBackButton />
        <AuthorCategoryChips
          items={categories.map((category) => ({
            id: category.id,
            label: category.title,
          }))}
        />

        <AuthorReaderPresence presence={presence} />

      <header
        className={cn(
          "rounded-3xl border border-ink/25 bg-white/80 p-5 shadow-sm shadow-black/5 ring-1 ring-ink/15 backdrop-blur-md sm:p-6",
          hasPresence && "mt-6",
        )}
      >
        <div className="flex items-start gap-4">
        {author.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={author.image}
            alt=""
            referrerPolicy="no-referrer"
            className="size-16 shrink-0 rounded-full border border-white/60 object-cover shadow-sm shadow-black/5 sm:size-20"
          />
        ) : (
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/70 text-2xl font-medium text-ink shadow-sm shadow-black/5 sm:size-20">
            {initial}
          </span>
        )}
        <div className="min-w-0 pt-0.5">
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Perfil
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
            <span className="min-w-0 truncate">{author.name}</span>
            {author.primaryRole === "author" ? <AuthorMark className="text-ink/70" /> : null}
          </h1>
          {author.username ? (
            <p className="mt-1 truncate text-sm text-ink/55">@{author.username}</p>
          ) : null}
          {role ? (
            <p className="mt-2 inline-flex rounded-full border border-white/50 bg-white/50 px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-ink/70 uppercase shadow-sm shadow-black/5 backdrop-blur-md">
              {role.kicker}
            </p>
          ) : null}
          {genres.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {genres.map((genre) => (
                <li
                  key={genre}
                  className="inline-flex rounded-full border border-white/50 bg-white/50 px-3 py-1 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md"
                >
                  {genre}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        </div>
        <BetaReaderInvite
          profileId={author.id}
          profileName={author.name}
          state={betaReader}
        />
      </header>

      {categories.length > 0 ? (
        <div className="mt-10 flex flex-col">
          {categories.map((category) => (
            <div key={category.id} id={category.id}>
              <TastingShelf
                items={category.items}
                kicker={category.kicker}
                title={category.title}
                subtitle={category.subtitle}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-10">
          <TastingShelf
            items={[]}
            kicker="Do autor"
            title="Disponíveis para degustação"
            subtitle="Trechos que esta pessoa liberou para a biblioteca."
            emptyTitle="Nenhuma degustação neste perfil"
            emptyBody="Quando o autor disponibilizar um capítulo, o trecho aparece aqui."
          />
        </div>
      )}
      </div>
      <BackToTop />
    </div>
  );
}

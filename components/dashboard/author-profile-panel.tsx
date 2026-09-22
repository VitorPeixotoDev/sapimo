import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MobileAreaMenu } from "@/components/dashboard/mobile-area-menu";
import { TastingShelf } from "@/components/dashboard/tasting-shelf";
import type { PublicAuthor } from "@/lib/authors/dal";
import { BIBLIOTECA_HREF } from "@/lib/dashboard/section";
import { GENRE_OPTIONS, ROLE_OPTIONS } from "@/lib/onboarding/options";

export function AuthorProfilePanel({
  author,
  showAreaMenu = false,
}: {
  author: PublicAuthor;
  showAreaMenu?: boolean;
}) {
  const role = ROLE_OPTIONS.find((option) => option.value === author.primaryRole);
  const genres = author.favoriteGenres
    .map((value) => GENRE_OPTIONS.find((option) => option.value === value)?.label ?? value)
    .filter(Boolean);
  const initial = author.name.slice(0, 1).toUpperCase() || "A";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {showAreaMenu ? (
        <div className="sticky top-0 z-20 mb-4 flex items-center bg-white/45 py-3 pl-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg md:hidden">
          <MobileAreaMenu />
        </div>
      ) : null}
      <Link
        href={BIBLIOTECA_HREF}
        className="mb-6 inline-flex w-fit items-center gap-2 rounded-2xl border border-white/50 bg-white/50 px-3 py-2 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/80"
      >
        <ArrowLeft className="size-4" strokeWidth={1.6} />
        Voltar à biblioteca
      </Link>

      <header className="flex items-start gap-4 rounded-3xl border border-ink/25 bg-white/80 p-5 shadow-sm shadow-black/5 ring-1 ring-ink/15 backdrop-blur-md sm:p-6">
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
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
            {author.name}
          </h1>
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
      </header>

      <div className="mt-10">
        <TastingShelf
          items={author.tastings}
          kicker="Do autor"
          title="Disponíveis para degustação"
          subtitle="Trechos que esta pessoa liberou para a biblioteca."
          emptyTitle="Nenhuma degustação neste perfil"
          emptyBody="Quando o autor disponibilizar um capítulo, o trecho aparece aqui."
        />
      </div>
    </div>
  );
}

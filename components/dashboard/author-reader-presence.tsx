"use client";

import Link from "next/link";
import { ArrowUpRight, Globe, MessageCircle, Users } from "lucide-react";
import type { AuthorReaderPresence, AuthorSiteBanner } from "@/lib/authors/presence";
import { followersLabel } from "@/lib/club/text";
import { rememberProfilePlace } from "@/lib/navigation/place";
import { cn } from "@/lib/utils";

export function AuthorReaderPresence({
  presence,
}: {
  presence: AuthorReaderPresence;
}) {
  const { site, club, community } = presence;
  if (!site && !club && !community) return null;

  return (
    <div className="flex flex-col gap-4">
      {site ? <SiteBanner site={site} /> : null}
      {club?.banner ? <ClubBanner href={club.href} src={club.banner} name={club.name} /> : null}
      {club || community ? (
        <div className={cn("grid gap-4", club && community && "md:grid-cols-2")}>
          {club ? (
            <Link
              href={club.href}
              className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/60 bg-white/75 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white"
            >
              <span className="flex min-w-0 flex-col p-5">
                <p className="flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                  <Users className="size-3.5" strokeWidth={1.6} />
                  Clube
                </p>
                <h2 className="mt-2 text-xl font-medium tracking-tight text-ink">
                  {club.name}
                </h2>
                {club.caption ? (
                  <p className="mt-1 text-sm leading-relaxed text-ink/65">{club.caption}</p>
                ) : null}
                <p className="mt-1 text-sm text-ink/55">
                  {followersLabel(club.followerCount)}
                </p>
                {club.posts.length > 0 ? (
                  <ul className="mt-4 flex flex-col gap-3">
                    {club.posts.map((post) => (
                      <li key={post.id} className="flex min-w-0 items-start gap-3">
                        {post.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.image}
                            alt=""
                            className="size-14 shrink-0 rounded-xl object-cover"
                          />
                        ) : null}
                        {post.excerpt ? (
                          <p className="line-clamp-3 min-w-0 text-sm leading-relaxed text-ink/75">
                            {post.excerpt}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-ink/55">Nenhuma postagem ainda.</p>
                )}
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-ink">
                  Abrir o clube
                  <ArrowUpRight className="size-4" />
                </span>
              </span>
            </Link>
          ) : null}
          {community ? (
            <Link
              href={community.href}
              className="flex min-w-0 flex-col rounded-3xl border border-white/60 bg-white/75 p-5 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white"
            >
              <p className="flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                <MessageCircle className="size-3.5" strokeWidth={1.6} />
                Comunidade
              </p>
              <h2 className="mt-2 text-xl font-medium tracking-tight text-ink">
                {community.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/65">
                O espaço que este autor abriu para autores e leitores.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-ink">
                Abrir a comunidade
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ClubBanner({
  href,
  src,
  name,
}: {
  href: string;
  src: string;
  name: string;
}) {
  return (
    <Link
      href={href}
      className="relative block min-h-56 overflow-hidden rounded-[28px] border border-ink/10 shadow-sm shadow-black/10 md:min-h-72"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="absolute inset-0 size-full object-cover" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
      <span className="relative flex min-h-56 flex-col justify-end p-5 text-white md:min-h-72 md:p-8">
        <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.2em] text-white/80 uppercase">
          <Users className="size-3.5" strokeWidth={1.6} />
          Clube
        </span>
        <span className="mt-2 max-w-xl text-3xl font-medium tracking-tight md:text-4xl">
          {name}
        </span>
      </span>
    </Link>
  );
}

function SiteBanner({ site }: { site: AuthorSiteBanner }) {
  return (
    <Link
      href={`${site.href}?origem=perfil`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => rememberProfilePlace()}
      className="group relative block min-h-56 overflow-hidden rounded-[28px] border border-ink/10 shadow-sm shadow-black/10 md:min-h-72"
    >
      {site.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={site.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
      ) : (
        <span
          className="absolute inset-0"
          style={{ background: site.background }}
        />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/15" />
      <span className="relative flex min-h-56 flex-col justify-end p-5 text-white md:min-h-72 md:p-8">
        <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.2em] text-white/80 uppercase">
          <Globe className="size-3.5" strokeWidth={1.6} />
          Site do autor
        </span>
        <span className="mt-2 max-w-xl text-3xl font-medium tracking-tight md:text-4xl">
          {site.title}
        </span>
        <span className="mt-2 max-w-lg text-sm leading-relaxed text-white/85">
          {site.tagline}
        </span>
        <span className="mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-ink">
          Visitar o site
          <ArrowUpRight className="size-4" />
        </span>
      </span>
    </Link>
  );
}

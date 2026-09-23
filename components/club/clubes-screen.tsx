"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { ClubDiscoveryFeed } from "@/components/club/club-discovery-feed";
import { authorProfileFromFeedHref } from "@/lib/authors/paths";
import type { DiscoveryClubPost, ProfileSearchHit } from "@/lib/club/types";
import {
  rememberClubesPlace,
  trackClubesPlace,
  type ClubesFeedId,
} from "@/lib/navigation/place";
import { useRestoreClubesPlace } from "@/components/navigation/return-place";
import { findAuthorProfiles } from "@/src/actions/club";
import { cn } from "@/lib/utils";

const FEEDS = [
  { id: "following", label: "Seguindo" },
  { id: "discovery", label: "Descoberta" },
] as const;

type FeedId = ClubesFeedId;

export function ClubesScreen({
  viewerId,
  following,
  hasMoreFollowing,
  discoveries,
  hasMoreDiscoveries,
}: {
  viewerId: string;
  following: DiscoveryClubPost[];
  hasMoreFollowing: boolean;
  discoveries: DiscoveryClubPost[];
  hasMoreDiscoveries: boolean;
}) {
  const [feed, setFeed] = useState<FeedId>("following");
  useRestoreClubesPlace(feed, setFeed);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProfileSearchHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const requestId = useRef(0);
  const searchId = useId();
  const searchingProfiles = query.trim().length >= 2;

  useEffect(() => {
    const node = document.querySelector("[data-dashboard-scroll]");
    if (!(node instanceof HTMLElement)) return;
    const onScroll = () => trackClubesPlace(feed);
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, [feed]);

  function openProfile() {
    rememberClubesPlace(feed);
  }

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults(null);
      setSearching(false);
      return;
    }

    const ticket = ++requestId.current;
    const timer = window.setTimeout(() => {
      setSearching(true);
      void findAuthorProfiles(term).then((result) => {
        if (ticket !== requestId.current) return;
        setSearching(false);
        if (result.ok) setResults(result.profiles);
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="flex flex-col md:gap-6 md:py-0">
      <header className="px-4 pt-6 md:px-0 md:pt-0">
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">Ler</p>
        <h1 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
          Clubes de autores
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
          As postagens de quem você segue e de quem ainda está por descobrir.
        </p>
      </header>

      <div className="sticky top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-20 mt-4 bg-white/90 backdrop-blur-lg md:static md:mt-0 md:bg-transparent md:backdrop-blur-none">
        <div className="px-4 py-3 md:px-0 md:py-0">
          <label htmlFor={searchId} className="sr-only">
            Buscar perfis
          </label>
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/55" />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar perfis"
              autoComplete="off"
              className="w-full rounded-2xl border border-white/50 bg-white/70 py-3 pr-4 pl-11 text-sm text-ink shadow-sm shadow-black/5 outline-none backdrop-blur-md placeholder:text-ink/40 focus:border-ink/25 focus:ring-1 focus:ring-ink/15"
            />
          </div>
        </div>
        <FeedSwitch value={feed} onChange={setFeed} />
      </div>

      {searchingProfiles ? (
        <ProfileResults
          results={results}
          searching={searching}
          query={query.trim()}
          onOpen={openProfile}
        />
      ) : (
        <>
          <div className={feed === "following" ? "block" : "hidden"}>
            <ClubDiscoveryFeed
              viewerId={viewerId}
              posts={following}
              hasMore={hasMoreFollowing}
              scope="following"
              empty="As postagens dos autores que você segue aparecem aqui."
              onOpenProfile={openProfile}
            />
          </div>
          <div className={feed === "discovery" ? "block" : "hidden"}>
            <ClubDiscoveryFeed
              viewerId={viewerId}
              posts={discoveries}
              hasMore={hasMoreDiscoveries}
              scope="discovery"
              empty="Ainda não há postagens de autores que você não segue."
              onOpenProfile={openProfile}
            />
          </div>
        </>
      )}
    </div>
  );
}

function FeedSwitch({
  value,
  onChange,
}: {
  value: FeedId;
  onChange: (value: FeedId) => void;
}) {
  return (
    <>
      <div
        role="tablist"
        aria-label="Feeds"
        className="flex border-b border-ink/10 md:hidden"
      >
        {FEEDS.map((item) => {
          const active = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className="relative flex-1 py-3 text-sm font-medium"
            >
              <span className={active ? "text-ink" : "text-ink/45"}>{item.label}</span>
              {active ? (
                <span className="absolute bottom-0 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-ink" />
              ) : null}
            </button>
          );
        })}
      </div>
      <div role="tablist" aria-label="Feeds" className="mt-5 hidden gap-2 md:flex">
        {FEEDS.map((item) => {
          const active = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition",
                active
                  ? "bg-ink text-paper shadow-sm shadow-black/10"
                  : "border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 hover:bg-white/80",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </>
  );
}

function ProfileResults({
  results,
  searching,
  query,
  onOpen,
}: {
  results: ProfileSearchHit[] | null;
  searching: boolean;
  query: string;
  onOpen: () => void;
}) {
  if (searching && !results) {
    return <p className="px-4 py-6 text-sm text-ink/55 md:px-0">Buscando perfis…</p>;
  }

  if (!results || results.length === 0) {
    return (
      <p className="mx-4 mt-4 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65 shadow-sm shadow-black/5 backdrop-blur-md md:mx-0">
        Nenhum perfil encontrado para “{query}”.
      </p>
    );
  }

  return (
    <ul className="mx-4 mt-4 flex flex-col gap-2 md:mx-0 md:max-w-xl">
      {results.map((profile) => {
        const initial = profile.authorName.slice(0, 1).toUpperCase() || "A";
        return (
          <li key={profile.authorId}>
            <Link
              href={authorProfileFromFeedHref(profile.authorId)}
              onClick={onOpen}
              className="flex items-center gap-3 rounded-3xl border border-white/50 bg-white/50 p-4 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/80"
            >
              {profile.authorImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.authorImage}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-12 shrink-0 rounded-full border border-white/60 object-cover shadow-sm shadow-black/5"
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/70 text-lg font-medium text-ink shadow-sm shadow-black/5">
                  {initial}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink">
                  {profile.authorName}
                </span>
                <span className="mt-0.5 block truncate text-xs text-ink/50">
                  {profile.clubName ?? "Perfil"}
                  {profile.following ? " · Seguindo" : ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

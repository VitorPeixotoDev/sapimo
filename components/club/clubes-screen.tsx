"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { ClubDiscoveryFeed } from "@/components/club/club-discovery-feed";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { authorProfileFromFeedHref } from "@/lib/authors/paths";
import type { DiscoveryClubPost, ProfileSearchHit } from "@/lib/club/types";
import {
  dashboardScroller,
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

const SEARCH_COMPACT_AFTER = 48;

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
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const revealScroll = useRef<number | null>(null);
  const pendingSearchFocus = useRef(false);
  const [searchCompact, setSearchCompact] = useState(false);
  const searchingProfiles = query.trim().length >= 2;
  const showMobileSearch = !searchCompact || query.trim().length > 0;

  useLayoutEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    if (document.activeElement === mobileSearchRef.current) return;
    const top = dashboardScroller()?.scrollTop ?? 0;
    if (top <= 8) {
      setSearchCompact(false);
      revealScroll.current = null;
      return;
    }
    if (revealScroll.current === null && query.trim().length === 0) {
      setSearchCompact(true);
    }
  }, [feed, query]);

  useEffect(() => {
    const node = dashboardScroller();
    if (!node) return;
    const onScroll = () => {
      trackClubesPlace(feed);
      if (!window.matchMedia("(max-width: 767px)").matches) return;
      const top = node.scrollTop;
      const typing =
        query.trim().length > 0 || document.activeElement === mobileSearchRef.current;
      if (top <= 8) {
        revealScroll.current = null;
        setSearchCompact(false);
        return;
      }
      if (typing) return;
      if (revealScroll.current !== null) {
        if (top > revealScroll.current + 24) {
          revealScroll.current = null;
          setSearchCompact(true);
        }
        return;
      }
      if (top > SEARCH_COMPACT_AFTER) setSearchCompact(true);
    };
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, [feed, query]);

  useEffect(() => {
    if (!showMobileSearch || !pendingSearchFocus.current) return;
    pendingSearchFocus.current = false;
    mobileSearchRef.current?.focus();
  }, [showMobileSearch]);

  function revealSearch() {
    pendingSearchFocus.current = true;
    revealScroll.current = dashboardScroller()?.scrollTop ?? 0;
    setSearchCompact(false);
  }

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
        <div className="md:hidden">
          {showMobileSearch ? (
            <div className="px-4 py-3">
              <ProfileSearchField
                id={searchId}
                value={query}
                inputRef={mobileSearchRef}
                onChange={setQuery}
              />
            </div>
          ) : null}
          <FeedSwitch
            variant="mobile"
            value={feed}
            onChange={setFeed}
            trailing={
              showMobileSearch ? null : (
                <button
                  type="button"
                  aria-label="Buscar perfis"
                  onClick={revealSearch}
                  className="mr-1 inline-flex size-11 shrink-0 items-center justify-center text-ink/70"
                >
                  <Search className="size-5" />
                </button>
              )
            }
          />
        </div>
        <div className="hidden md:block">
          <div className="md:px-0 md:py-0">
            <ProfileSearchField
              id={`${searchId}-desktop`}
              value={query}
              onChange={setQuery}
            />
          </div>
          <FeedSwitch variant="desktop" value={feed} onChange={setFeed} />
        </div>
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
              active={feed === "following"}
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
              active={feed === "discovery"}
              empty="Ainda não há postagens de autores que você não segue."
              onOpenProfile={openProfile}
            />
          </div>
        </>
      )}
    </div>
  );
}

function ProfileSearchField({
  id,
  value,
  onChange,
  inputRef,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  return (
    <>
      <label htmlFor={id} className="sr-only">
        Buscar perfis
      </label>
      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/55" />
        <input
          ref={inputRef}
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Buscar por nome ou @usuário"
          autoComplete="off"
          className="w-full rounded-2xl border border-white/50 bg-white/70 py-3 pr-4 pl-11 text-sm text-ink shadow-sm shadow-black/5 outline-none backdrop-blur-md placeholder:text-ink/40 focus:border-ink/25 focus:ring-1 focus:ring-ink/15"
        />
      </div>
    </>
  );
}

function FeedSwitch({
  variant,
  value,
  onChange,
  trailing,
}: {
  variant: "mobile" | "desktop";
  value: FeedId;
  onChange: (value: FeedId) => void;
  trailing?: ReactNode;
}) {
  if (variant === "desktop") {
    return (
      <div role="tablist" aria-label="Feeds" className="mt-5 flex gap-2">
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
    );
  }

  return (
    <div className="flex items-center border-b border-ink/10">
      <div role="tablist" aria-label="Feeds" className="flex min-w-0 flex-1">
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
      {trailing}
    </div>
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
                <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink">
                  <span className="truncate">{profile.authorName}</span>
                  {profile.isAuthor ? <AuthorMark userId={profile.authorId} /> : null}
                </span>
                <span className="mt-0.5 block truncate text-xs text-ink/50">
                  @{profile.username}
                  {profile.clubName ? ` · ${profile.clubName}` : ""}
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

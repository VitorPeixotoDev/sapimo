"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { ReviewDiscoveryFeed } from "@/components/review-clubs/review-feed";
import { useRestoreResenhasPlace } from "@/components/navigation/return-place";
import type { DiscoveryReview, ReviewClubSearchHit } from "@/lib/review-clubs/types";
import { newReviewHref, RESENHAS_NOVA_HREF } from "@/lib/review-clubs/paths";
import {
  dashboardScroller,
  rememberResenhasPlace,
  trackResenhasPlace,
  type ClubesFeedId,
} from "@/lib/navigation/place";
import { searchReviewClubs } from "@/src/actions/review-clubs";
import { cn } from "@/lib/utils";

const FEEDS = [
  { id: "following", label: "Seguindo" },
  { id: "discovery", label: "Descoberta" },
] as const;

const SEARCH_COMPACT_AFTER = 48;

type FeedId = ClubesFeedId;

export function ReviewClubFeedScreen({
  following,
  hasMoreFollowing,
  discoveries,
  hasMoreDiscoveries,
  ownedClubs,
  canCreate,
}: {
  following: DiscoveryReview[];
  hasMoreFollowing: boolean;
  discoveries: DiscoveryReview[];
  hasMoreDiscoveries: boolean;
  ownedClubs: { name: string; slug: string }[];
  canCreate: boolean;
}) {
  const [feed, setFeed] = useState<FeedId>("following");
  useRestoreResenhasPlace(feed, setFeed);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ReviewClubSearchHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const requestId = useRef(0);
  const searchId = useId();
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const revealScroll = useRef<number | null>(null);
  const pendingSearchFocus = useRef(false);
  const [searchCompact, setSearchCompact] = useState(false);
  const searchingClubs = query.trim().length >= 2;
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
      trackResenhasPlace(feed);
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

  function openClub() {
    rememberResenhasPlace(feed);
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
      void searchReviewClubs(term).then((result) => {
        if (ticket !== requestId.current) return;
        setSearching(false);
        if (result.ok) setResults(result.clubs);
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="flex flex-col md:gap-6 md:py-0">
      <header className="px-4 pt-6 md:px-0 md:pt-0">
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">Ler</p>
        <h1 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
          Clube de Resenhas
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
          As resenhas dos clubes que você segue e dos que ainda estão por descobrir.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {ownedClubs.length > 0 ? (
            <NewReviewAction clubs={ownedClubs} onOpen={openClub} />
          ) : null}
          {canCreate ? (
            <Link
              href={RESENHAS_NOVA_HREF}
              onClick={openClub}
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-medium",
                ownedClubs.length > 0
                  ? "border border-ink/15 bg-white/70 text-ink"
                  : "bg-ink text-paper",
              )}
            >
              <Plus className="size-4" strokeWidth={1.8} />
              Criar clube
            </Link>
          ) : null}
        </div>
      </header>

      <div className="sticky top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-20 mt-4 bg-white/90 backdrop-blur-lg md:static md:mt-0 md:bg-transparent md:backdrop-blur-none">
        <div className="md:hidden">
          {showMobileSearch ? (
            <div className="px-4 py-3">
              <ClubSearchField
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
                  aria-label="Buscar clubes"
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
            <ClubSearchField id={`${searchId}-desktop`} value={query} onChange={setQuery} />
          </div>
          <FeedSwitch variant="desktop" value={feed} onChange={setFeed} />
        </div>
      </div>

      {searchingClubs ? (
        <ClubResults
          results={results}
          searching={searching}
          query={query.trim()}
          onOpen={openClub}
        />
      ) : (
        <>
          <div className={feed === "following" ? "block" : "hidden"}>
            <ReviewDiscoveryFeed
              reviews={following}
              hasMore={hasMoreFollowing}
              scope="following"
              active={feed === "following"}
              empty="As resenhas dos clubes que você segue aparecem aqui."
              onOpenClub={openClub}
            />
          </div>
          <div className={feed === "discovery" ? "block" : "hidden"}>
            <ReviewDiscoveryFeed
              reviews={discoveries}
              hasMore={hasMoreDiscoveries}
              scope="discovery"
              active={feed === "discovery"}
              empty="Ainda não há resenhas de clubes que você não segue."
              onOpenClub={openClub}
            />
          </div>
        </>
      )}
    </div>
  );
}

function NewReviewAction({
  clubs,
  onOpen,
}: {
  clubs: { name: string; slug: string }[];
  onOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const single = clubs.length === 1 ? clubs[0] : null;

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (single) {
    return (
      <Link
        href={newReviewHref(single.slug)}
        onClick={onOpen}
        className="inline-flex h-11 items-center gap-2 rounded-2xl bg-ink px-4 text-sm font-medium text-paper"
      >
        <Plus className="size-4" strokeWidth={1.8} />
        Nova resenha
      </Link>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-11 items-center gap-2 rounded-2xl bg-ink px-4 text-sm font-medium text-paper"
      >
        <Plus className="size-4" strokeWidth={1.8} />
        Nova resenha
      </button>
      {open ? (
        <div className="absolute left-0 z-30 mt-2 min-w-56 overflow-hidden rounded-2xl border border-white/70 bg-white p-1 shadow-lg shadow-black/10">
          <p className="px-3 py-2 text-[11px] font-medium tracking-[0.16em] text-ink/45 uppercase">
            Publicar em
          </p>
          <ul role="menu" aria-label="Escolher o clube da resenha">
          {clubs.map((club) => (
            <li key={club.slug} role="none">
              <Link
                href={newReviewHref(club.slug)}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpen();
                }}
                className="block rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-ink/5"
              >
                {club.name}
              </Link>
            </li>
          ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ClubSearchField({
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
        Buscar clubes de resenhas
      </label>
      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink/55" />
        <input
          ref={inputRef}
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Buscar por clube, nome ou @usuário"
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

function ClubResults({
  results,
  searching,
  query,
  onOpen,
}: {
  results: ReviewClubSearchHit[] | null;
  searching: boolean;
  query: string;
  onOpen: () => void;
}) {
  if (searching && !results) {
    return <p className="px-4 py-6 text-sm text-ink/55 md:px-0">Buscando clubes…</p>;
  }

  if (!results || results.length === 0) {
    return (
      <p className="mx-4 mt-4 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65 shadow-sm shadow-black/5 backdrop-blur-md md:mx-0">
        Nenhum clube encontrado para “{query}”.
      </p>
    );
  }

  return (
    <ul className="mx-4 mt-4 flex flex-col gap-2 md:mx-0 md:max-w-xl">
      {results.map((club) => {
        const initial = club.creatorName.slice(0, 1).toUpperCase() || "L";
        return (
          <li key={club.clubId}>
            <Link
              href={club.href}
              onClick={onOpen}
              className="flex items-center gap-3 rounded-3xl border border-white/50 bg-white/50 p-4 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/80"
            >
              {club.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={club.image}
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
                <span className="block truncate text-sm font-medium text-ink">{club.name}</span>
                <span className="mt-0.5 block truncate text-xs text-ink/50">
                  {club.creatorName}
                  {club.username ? ` · @${club.username}` : ""}
                  {club.following ? " · Seguindo" : ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

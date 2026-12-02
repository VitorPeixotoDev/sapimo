"use client";

import { useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BIBLIOTECA_HREF, CLUBES_HREF } from "@/lib/dashboard/section";
import {
  dashboardScroller,
  readClubesPlace,
  readProfilePlace,
  readResenhasPlace,
  writeClubesPlace,
  writeResenhasPlace,
  type ClubesFeedId,
} from "@/lib/navigation/place";

export function useRestoreClubesPlace(
  feed: ClubesFeedId,
  setFeed: (feed: ClubesFeedId) => void,
) {
  useLayoutEffect(() => {
    const place = readClubesPlace();
    if (!place?.restore) return;
    if (place.feed !== feed) {
      setFeed(place.feed);
      return;
    }
    scrollDashboard(place.scrollTop);
    queueMicrotask(() => {
      const current = readClubesPlace();
      if (!current?.restore) return;
      writeClubesPlace({ ...current, restore: false });
    });
  }, [feed, setFeed]);
}

export function useRestoreResenhasPlace(
  feed: ClubesFeedId,
  setFeed: (feed: ClubesFeedId) => void,
) {
  useLayoutEffect(() => {
    const place = readResenhasPlace();
    if (!place?.restore) return;
    if (place.feed !== feed) {
      setFeed(place.feed);
      return;
    }
    scrollDashboard(place.scrollTop);
    queueMicrotask(() => {
      const current = readResenhasPlace();
      if (!current?.restore) return;
      writeResenhasPlace({ ...current, restore: false });
    });
  }, [feed, setFeed]);
}

export function ProfileBackButton() {
  const router = useRouter();

  function goBack() {
    const fromClubes = new URLSearchParams(window.location.search).get("origem") === "clubes";
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fromClubes ? CLUBES_HREF : BIBLIOTECA_HREF);
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="mb-4 inline-flex min-h-11 w-fit items-center gap-1.5 text-sm text-ink/55 transition hover:text-ink"
    >
      <ArrowLeft className="size-4" strokeWidth={1.6} />
      Voltar
    </button>
  );
}

export function useRestoreProfilePlace() {
  useLayoutEffect(() => {
    const place = readProfilePlace();
    if (!place?.restore) return;
    scrollDashboard(place.scrollTop);
    queueMicrotask(() => {
      const current = readProfilePlace();
      if (!current?.restore) return;
      try {
        sessionStorage.setItem(
          "sapimo:return:perfil",
          JSON.stringify({ ...current, restore: false }),
        );
      } catch {
        // A posição desta volta já foi aplicada.
      }
    });
  }, []);
}

export function RestoreProfileScroll() {
  useRestoreProfilePlace();
  return null;
}

export function BackToProfileButton({ fallbackHref }: { fallbackHref: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      aria-label="Voltar ao perfil"
      onClick={() => {
        const place = readProfilePlace();
        if (place?.href) {
          writeProfileRestore(place.href, place.scrollTop);
          router.push(place.href);
          return;
        }
        router.push(fallbackHref);
      }}
      className="fixed z-50 inline-flex size-10 items-center justify-center rounded-full bg-black text-white top-[max(0.75rem,env(safe-area-inset-top))] left-3 md:top-8 md:left-8 md:size-11 md:rounded-none md:bg-transparent md:text-ink"
    >
      <ArrowLeft className="size-5" strokeWidth={1.6} />
    </button>
  );
}

function writeProfileRestore(href: string, scrollTop: number) {
  try {
    sessionStorage.setItem(
      "sapimo:return:perfil",
      JSON.stringify({ href, scrollTop, restore: true }),
    );
  } catch {
    // O botão ainda abre o perfil.
  }
}

function scrollDashboard(top: number) {
  const node = dashboardScroller();
  if (!node) return;
  node.scrollTop = top;
}

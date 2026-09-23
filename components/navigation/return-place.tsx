"use client";

import { useLayoutEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CLUBES_HREF } from "@/lib/dashboard/section";
import {
  dashboardScroller,
  readClubesPlace,
  readProfilePlace,
  writeClubesPlace,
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

export function BackToFeedButton() {
  const params = useSearchParams();
  const router = useRouter();
  if (params.get("origem") !== "clubes") return null;

  return (
    <button
      type="button"
      onClick={() => {
        const place = readClubesPlace();
        if (place) writeClubesPlace({ ...place, restore: true });
        router.push(CLUBES_HREF);
      }}
      className="mb-4 inline-flex w-fit items-center gap-1.5 text-xs text-ink/40 transition hover:text-ink/70 md:hidden"
    >
      <ArrowLeft className="size-3.5" strokeWidth={1.5} />
      Voltar ao feed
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

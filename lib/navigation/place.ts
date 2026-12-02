export const DASHBOARD_SCROLL = "dashboard-scroll";

const CLUBES_KEY = "sapimo:return:clubes";
const RESENHAS_KEY = "sapimo:return:resenhas";
const PROFILE_KEY = "sapimo:return:perfil";

export type ClubesFeedId = "following" | "discovery";

export type ClubesPlace = {
  scrollTop: number;
  feed: ClubesFeedId;
  restore: boolean;
};

export type ProfilePlace = {
  href: string;
  scrollTop: number;
  restore: boolean;
};

export function dashboardScroller() {
  const node = document.querySelector(`[data-${DASHBOARD_SCROLL}]`);
  return node instanceof HTMLElement ? node : null;
}

export function readClubesPlace(): ClubesPlace | null {
  return readPlace<ClubesPlace>(CLUBES_KEY);
}

export function writeClubesPlace(place: ClubesPlace) {
  writePlace(CLUBES_KEY, place);
}

export function rememberClubesPlace(feed: ClubesFeedId) {
  writeClubesPlace({
    scrollTop: dashboardScroller()?.scrollTop ?? 0,
    feed,
    restore: true,
  });
}

export function readResenhasPlace(): ClubesPlace | null {
  return readPlace<ClubesPlace>(RESENHAS_KEY);
}

export function writeResenhasPlace(place: ClubesPlace) {
  writePlace(RESENHAS_KEY, place);
}

export function rememberResenhasPlace(feed: ClubesFeedId) {
  writeResenhasPlace({
    scrollTop: dashboardScroller()?.scrollTop ?? 0,
    feed,
    restore: true,
  });
}

export function trackResenhasPlace(feed: ClubesFeedId) {
  const current = readResenhasPlace();
  if (current?.restore) return;
  writeResenhasPlace({
    scrollTop: dashboardScroller()?.scrollTop ?? 0,
    feed,
    restore: false,
  });
}

export function trackClubesPlace(feed: ClubesFeedId) {
  const current = readClubesPlace();
  if (current?.restore) return;
  writeClubesPlace({
    scrollTop: dashboardScroller()?.scrollTop ?? 0,
    feed,
    restore: false,
  });
}

export function readProfilePlace(): ProfilePlace | null {
  return readPlace<ProfilePlace>(PROFILE_KEY);
}

export function rememberProfilePlace() {
  writePlace(PROFILE_KEY, {
    href: `${window.location.pathname}${window.location.search}`,
    scrollTop: dashboardScroller()?.scrollTop ?? 0,
    restore: true,
  });
}

function readPlace<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writePlace(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // O retorno ainda funciona; só não guarda a rolagem neste aparelho.
  }
}

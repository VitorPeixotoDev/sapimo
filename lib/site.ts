export const SITE_ORIGIN = "https://sapimo.com.br";

function isLocalHost(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

export function shareOrigin(currentOrigin?: string) {
  const origin =
    currentOrigin ?? (typeof window === "undefined" ? undefined : window.location.origin);
  if (!origin) return SITE_ORIGIN;
  try {
    const url = new URL(origin);
    if (isLocalHost(url.hostname)) return url.origin;
  } catch {
    return SITE_ORIGIN;
  }
  return SITE_ORIGIN;
}

export function shareUrl(path: string, currentOrigin?: string) {
  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      if (isLocalHost(url.hostname)) return path;
      return `${SITE_ORIGIN}${url.pathname}${url.search}${url.hash}`;
    } catch {
      return path;
    }
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${shareOrigin(currentOrigin)}${normalized}`;
}

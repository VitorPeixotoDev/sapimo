import {
  BIBLIOTECA_HREF,
  ORIGINAIS_HREF,
  prefersAuthorLayout,
} from "@/lib/dashboard/section";
import type { PrimaryRole } from "@/src/db/schema";

export const LAST_SIDE_COOKIE = "sapimo-side";

export type DashboardSide = "author" | "reader";

export function parseDashboardSide(value: string | undefined | null): DashboardSide | null {
  if (value === "author" || value === "reader") return value;
  return null;
}

export function sideForPath(pathname: string): DashboardSide | null {
  if (pathname.startsWith("/editor")) return "author";
  if (!pathname.startsWith("/dashboard")) return null;
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/autor")) return "reader";
  if (pathname.startsWith("/dashboard/clubes")) return "reader";
  if (pathname.startsWith("/dashboard/comunidades")) return "reader";
  if (pathname.startsWith("/dashboard/resenhas")) return "reader";
  if (pathname.startsWith("/dashboard/carrinho")) return null;

  if (pathname === "/dashboard/clube") return "author";
  if (pathname.startsWith("/dashboard/clube/")) return "reader";
  if (pathname === "/dashboard/comunidade") return "author";
  if (pathname.startsWith("/dashboard/comunidade/")) return "reader";

  if (
    pathname.startsWith("/dashboard/originais") ||
    pathname.startsWith("/dashboard/site") ||
    pathname.startsWith("/dashboard/loja") ||
    pathname.startsWith("/dashboard/painel")
  ) {
    return "author";
  }

  return null;
}

export function dashboardReturnHref(role: PrimaryRole, side: DashboardSide | null) {
  if (!prefersAuthorLayout(role)) return BIBLIOTECA_HREF;
  return side === "reader" ? BIBLIOTECA_HREF : ORIGINAIS_HREF;
}

export function writeLastSideCookie(side: DashboardSide) {
  document.cookie = `${LAST_SIDE_COOKIE}=${side}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

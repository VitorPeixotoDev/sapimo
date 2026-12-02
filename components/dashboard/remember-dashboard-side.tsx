"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  LAST_SIDE_COOKIE,
  parseDashboardSide,
  sideForPath,
  writeLastSideCookie,
} from "@/lib/dashboard/last-side";

export function RememberDashboardSide() {
  const pathname = usePathname();

  useEffect(() => {
    const side = sideForPath(pathname);
    if (!side) return;
    const current = document.cookie
      .split("; ")
      .find((part) => part.startsWith(`${LAST_SIDE_COOKIE}=`))
      ?.slice(LAST_SIDE_COOKIE.length + 1);
    if (parseDashboardSide(current) === side) return;
    writeLastSideCookie(side);
  }, [pathname]);

  return null;
}

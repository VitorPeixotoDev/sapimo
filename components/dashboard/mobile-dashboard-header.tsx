"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { MobileAreaMenu } from "@/components/dashboard/mobile-area-menu";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import type { AuthUser } from "@/lib/auth/types";
import {
  CARRINHO_HREF,
  matchesDashboardPath,
  prefersAuthorLayout,
} from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";

export function MobileDashboardHeader({
  user,
  preferences,
  panelNotices = 0,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  panelNotices?: number;
}) {
  const pathname = usePathname();
  const onCart = matchesDashboardPath(pathname, CARRINHO_HREF);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-white/90 py-3 pr-4 pl-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg md:hidden">
      <div className="flex items-center gap-1">
        <MobileAreaMenu
          authorLayout={prefersAuthorLayout(preferences.primaryRole)}
          panelNotices={panelNotices}
        />
        {onCart ? null : (
          <Link
            href={CARRINHO_HREF}
            aria-label="Carrinho"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[#f3e2b0] text-[#6f4e12] shadow-[inset_0_0_0_1px_rgba(176,132,46,0.5)] transition hover:bg-[#edd48a]"
          >
            <ShoppingCart className="size-5" strokeWidth={1.7} />
          </Link>
        )}
      </div>
      <ProfileEditor user={user} preferences={preferences} variant="avatar" />
    </header>
  );
}

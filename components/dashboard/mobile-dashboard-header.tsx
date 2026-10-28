"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { MobileAreaMenu } from "@/components/dashboard/mobile-area-menu";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import type { AuthUser } from "@/lib/auth/types";
import {
  BIBLIOTECA_HREF,
  CARRINHO_HREF,
  matchesDashboardPath,
  prefersAuthorLayout,
} from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";

export function MobileDashboardHeader({
  user,
  preferences,
  panelNotices = 0,
  communityNotices = 0,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  panelNotices?: number;
  communityNotices?: number;
}) {
  const pathname = usePathname();
  const onCart = matchesDashboardPath(pathname, CARRINHO_HREF);

  return (
    <header className="sticky top-0 z-30 bg-white/90 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-lg md:hidden">
      <div className="relative">
        <div className="flex h-11 items-center justify-between pr-4 pl-2">
          <div className="relative z-10 flex items-center gap-1">
            <MobileAreaMenu
              authorLayout={prefersAuthorLayout(preferences.primaryRole)}
              panelNotices={panelNotices}
              communityNotices={communityNotices}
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
          <div className="relative z-10">
            <ProfileEditor
              user={user}
              preferences={preferences}
              variant="avatar"
            />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
          <Link
            href={BIBLIOTECA_HREF}
            className="pointer-events-auto flex h-8 items-center overflow-hidden"
          >
            <img
              src="/Sapimo._logo_header.png"
              alt="Sapimo"
              draggable={false}
              className="h-16 w-auto max-w-none"
            />
          </Link>
        </div>
      </div>
    </header>
  );
}

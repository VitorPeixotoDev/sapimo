"use client";

import { MobileAreaMenu } from "@/components/dashboard/mobile-area-menu";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import type { AuthUser } from "@/lib/auth/types";
import { prefersAuthorLayout } from "@/lib/dashboard/section";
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
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-white/90 py-3 pr-4 pl-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg md:hidden">
      <MobileAreaMenu
        authorLayout={prefersAuthorLayout(preferences.primaryRole)}
        panelNotices={panelNotices}
      />
      <ProfileEditor user={user} preferences={preferences} variant="avatar" />
    </header>
  );
}

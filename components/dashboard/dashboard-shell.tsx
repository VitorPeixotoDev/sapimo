import type { ReactNode } from "react";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { PaperScene } from "@/components/shell/paper-scene";
import type { AuthUser } from "@/lib/auth/types";
import {
  prefersAuthorLayout,
  type DashboardSection,
} from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

export function DashboardShell({
  user,
  preferences,
  section,
  hasSavedTastings = false,
  children,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  section: DashboardSection;
  hasSavedTastings?: boolean;
  children: ReactNode;
}) {
  const authorLayout = prefersAuthorLayout(preferences.primaryRole);

  return (
    <PaperScene>
      <div
        className={cn(
          "flex h-dvh min-h-dvh w-full overflow-hidden bg-white/40 backdrop-blur-lg",
          authorLayout ? "flex-row" : "flex-col md:flex-row",
        )}
      >
        <DashboardSidebar
          user={user}
          preferences={preferences}
          section={section}
          hasSavedTastings={hasSavedTastings}
        />
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-y-auto",
            section === "biblioteca"
              ? "p-0 md:p-8 max-md:scroll-pb-[calc(8.5rem+env(safe-area-inset-bottom))]"
              : "p-6 sm:p-8",
          )}
        >
          {children}
        </div>
      </div>
    </PaperScene>
  );
}

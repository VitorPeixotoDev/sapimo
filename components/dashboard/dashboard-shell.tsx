import type { ReactNode } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { AuthorMobileTabs } from "@/components/dashboard/author-mobile-tabs";
import { RememberDashboardSide } from "@/components/dashboard/remember-dashboard-side";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { MobileDashboardHeader } from "@/components/dashboard/mobile-dashboard-header";
import { PaperScene } from "@/components/shell/paper-scene";
import type { AuthUser } from "@/lib/auth/types";
import { countPendingBetaReaderRequests } from "@/lib/beta-reader/dal";
import { countCommunityNotices } from "@/lib/communities/notices";
import { countUnseenAuthorComments } from "@/lib/dashboard/author-panel";
import { getDashboardNavSections } from "@/lib/dashboard/nav-preference";
import { DASHBOARD_SCROLL } from "@/lib/navigation/place";
import {
  CARRINHO_HREF,
  prefersAuthorLayout,
  type DashboardChrome,
} from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { getSubscriberAuthors } from "@/lib/subscription/author-access";
import { SubscriberAccessProvider } from "@/components/subscription/subscriber-access";
import { cn } from "@/lib/utils";

export async function DashboardShell({
  user,
  preferences,
  section,
  panelNotices: panelNoticesOverride,
  paywallOpen = false,
  children,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  section: DashboardChrome;
  panelNotices?: number;
  paywallOpen?: boolean;
  children: ReactNode;
}) {
  const authorLayout = prefersAuthorLayout(preferences.primaryRole);
  const userId = user.id;
  const [panelNotices, communityNotices, navSections, subscriberAuthors] = await Promise.all([
    panelNoticesOverride !== undefined
      ? Promise.resolve(panelNoticesOverride)
      : authorLayout && userId
        ? loadPanelNotices(userId)
        : Promise.resolve(0),
    userId ? countCommunityNotices(userId) : Promise.resolve(0),
    getDashboardNavSections(userId),
    userId ? getSubscriberAuthors(userId) : Promise.resolve(false),
  ]);
  const hidesSidebarOnMobile =
    section === "biblioteca" ||
    section === "originais" ||
    section === "loja" ||
    section === "clube" ||
    section === "painel" ||
    section === "comunidade" ||
    section === "clubes" ||
    section === "comunidades" ||
    section === "resenhas" ||
    section === "carrinho";
  const hasMobileTabBar =
    section === "biblioteca" ||
    section === "originais" ||
    (authorLayout && section === "loja");

  return (
    <SubscriberAccessProvider
      subscriberAuthors={subscriberAuthors}
      initialOpen={paywallOpen}
    >
    <PaperScene>
      <RememberDashboardSide />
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
          panelNotices={panelNotices}
          communityNotices={communityNotices}
          sections={navSections}
        />
        <div
          data-dashboard-scroll={DASHBOARD_SCROLL}
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-y-auto",
            hidesSidebarOnMobile
              ? cn(
                  "p-0 md:p-8",
                  hasMobileTabBar &&
                    "max-md:scroll-pb-[calc(8.5rem+env(safe-area-inset-bottom))]",
                )
              : "p-6 sm:p-8",
          )}
        >
          {section === "carrinho" ? null : (
            <MobileDashboardHeader
              user={user}
              preferences={preferences}
              panelNotices={panelNotices}
              communityNotices={communityNotices}
            />
          )}
          {children}
        </div>
        {authorLayout ? <AuthorMobileTabs /> : null}
        {section === "carrinho" ? null : (
          <Link
            href={CARRINHO_HREF}
            aria-label="Carrinho"
            className="fixed top-6 right-6 z-40 hidden size-12 items-center justify-center rounded-full bg-[#f3e2b0] text-[#6f4e12] shadow-[0_10px_28px_rgba(35,36,33,0.16),inset_0_0_0_1px_rgba(176,132,46,0.5)] transition hover:bg-[#edd48a] md:inline-flex"
          >
            <ShoppingCart className="size-5" strokeWidth={1.7} />
          </Link>
        )}
      </div>
    </PaperScene>
    </SubscriberAccessProvider>
  );
}

async function loadPanelNotices(userId: string) {
  const [comments, requests] = await Promise.all([
    countUnseenAuthorComments(userId),
    countPendingBetaReaderRequests(userId),
  ]);
  return comments + requests;
}

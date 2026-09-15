import { BibliotecaPanel } from "@/components/dashboard/biblioteca-panel";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { OriginaisPanel } from "@/components/dashboard/originais-panel";
import { PaperScene } from "@/components/shell/paper-scene";
import type { AuthUser } from "@/lib/auth/types";
import type { DashboardSection } from "@/lib/dashboard/section";
import type { DocumentListItem } from "@/lib/documents/types";
import type { LiteraryPreferences } from "@/lib/onboarding";
import type { TastingListItem } from "@/lib/tasting/types";

export function DashboardHome({
  user,
  documents,
  dailyWords,
  preferences,
  section,
  tastings,
}: {
  user: AuthUser;
  documents: DocumentListItem[];
  dailyWords: { date: string; words: number }[];
  preferences: LiteraryPreferences;
  section: DashboardSection;
  tastings: TastingListItem[];
}) {
  return (
    <PaperScene>
      <div className="flex h-dvh min-h-dvh w-full flex-col overflow-hidden bg-white/40 backdrop-blur-lg md:flex-row">
        <DashboardSidebar
          user={user}
          preferences={preferences}
          section={section}
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto p-6 sm:p-8">
          {section === "originais" ? (
            <OriginaisPanel documents={documents} dailyWords={dailyWords} />
          ) : (
            <BibliotecaPanel preferences={preferences} tastings={tastings} />
          )}
        </div>
      </div>
    </PaperScene>
  );
}

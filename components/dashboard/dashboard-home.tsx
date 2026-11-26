import { BibliotecaPanel } from "@/components/dashboard/biblioteca-panel";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { OriginaisPanel } from "@/components/dashboard/originais-panel";
import type { AuthUser } from "@/lib/auth/types";
import type { DashboardSection } from "@/lib/dashboard/section";
import type { DocumentListItem } from "@/lib/documents/types";
import { NOTES_DRAWER_ID, type NoteListItem } from "@/lib/notes/types";
import type { LiteraryPreferences } from "@/lib/onboarding";
import type { TastingListItem } from "@/lib/tasting/types";

export function DashboardHome({
  user,
  documents,
  notes = [],
  dailyWords,
  preferences,
  section,
  tastings,
  betaTastings = [],
  savedTastings,
  initialDrawer,
  betaCommentCounts = {},
  paywallOpen = false,
}: {
  user: AuthUser;
  documents: DocumentListItem[];
  notes?: NoteListItem[];
  dailyWords: { date: string; words: number }[];
  preferences: LiteraryPreferences;
  section: DashboardSection;
  tastings: TastingListItem[];
  betaTastings?: TastingListItem[];
  savedTastings: TastingListItem[];
  initialDrawer?: typeof NOTES_DRAWER_ID;
  betaCommentCounts?: Record<string, number>;
  paywallOpen?: boolean;
}) {
  return (
    <DashboardShell
      user={user}
      preferences={preferences}
      section={section}
      paywallOpen={paywallOpen}
    >
      {section === "originais" ? (
        <OriginaisPanel
          documents={documents}
          notes={notes}
          dailyWords={dailyWords}
          initialDrawer={initialDrawer}
          betaCommentCounts={betaCommentCounts}
        />
      ) : (
        <BibliotecaPanel
          preferences={preferences}
          tastings={tastings}
          betaTastings={betaTastings}
          savedTastings={savedTastings}
        />
      )}
    </DashboardShell>
  );
}

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SectionFrame } from "@/components/dashboard/section-frame";
import type { AuthUser } from "@/lib/auth/types";
import type { PresencePageId } from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";

export function PresencePage({
  user,
  preferences,
  section,
  title,
  subtitle,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  section: PresencePageId;
  title: string;
  subtitle: string;
}) {
  return (
    <DashboardShell user={user} preferences={preferences} section={section}>
      <div className="px-4 py-6 md:px-0 md:py-0">
        <PresenceBody title={title} subtitle={subtitle} />
      </div>
    </DashboardShell>
  );
}

function PresenceBody({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <SectionFrame kicker="Presença" title={title} subtitle={subtitle}>
      {null}
    </SectionFrame>
  );
}

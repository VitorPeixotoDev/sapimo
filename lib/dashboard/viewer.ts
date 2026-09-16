import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { resolveUserImage } from "@/lib/avatar/dal";
import type { AuthUser } from "@/lib/auth/types";
import { getLiteraryPreferences } from "@/lib/onboarding";
import type { LiteraryPreferences } from "@/lib/onboarding";

export type DashboardViewer = {
  userId: string;
  user: AuthUser;
  preferences: LiteraryPreferences;
};

export async function requireDashboardViewer(): Promise<DashboardViewer> {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const preferences = await getLiteraryPreferences(session.user.id);

  if (!preferences) {
    redirect("/onboarding");
  }

  const image = await resolveUserImage(session.user.id, session.user.image);

  return {
    userId: session.user.id,
    user: { ...session.user, image },
    preferences,
  };
}

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { resolveUserImage } from "@/lib/avatar/dal";
import type { AuthUser } from "@/lib/auth/types";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";
import { countUnseenAuthorComments } from "@/lib/dashboard/author-panel";
import {
  BIBLIOTECA_HREF,
  prefersAuthorLayout,
} from "@/lib/dashboard/section";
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

  const [preferences, image, identity] = await Promise.all([
    getLiteraryPreferences(session.user.id),
    resolveUserImage(session.user.id, session.user.image),
    db
      .select({ username: users.username })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1)
      .then((rows) => rows[0] ?? null),
  ]);

  if (!preferences) {
    redirect("/onboarding");
  }

  if (prefersAuthorLayout(preferences.primaryRole)) {
    void countUnseenAuthorComments(session.user.id).catch(() => undefined);
  }

  return {
    userId: session.user.id,
    user: { ...session.user, image, username: identity?.username ?? null },
    preferences,
  };
}

export function canAccessAuthorWorkspace(viewer: DashboardViewer) {
  if (!prefersAuthorLayout(viewer.preferences.primaryRole)) {
    return false;
  }

  return hasAuthorEntitlement(viewer.userId);
}

export async function requireAuthorWorkspace(): Promise<DashboardViewer> {
  const viewer = await requireDashboardViewer();

  if (!canAccessAuthorWorkspace(viewer)) {
    redirect(BIBLIOTECA_HREF);
  }

  return viewer;
}

export function hasAuthorEntitlement(_userId: string) {
  // A valid subscription will be required here later.
  return true;
}

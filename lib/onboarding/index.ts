import { cache } from "react";
import { eq } from "drizzle-orm";
import type { DashboardNavSections } from "@/lib/dashboard/nav-sections";
import { db } from "@/src/db";
import {
  userPreferences,
  type PrimaryRole,
  type ProseStyle,
} from "@/src/db/schema";

export type LiteraryPreferences = {
  primaryRole: PrimaryRole;
  favoriteGenres: string[];
  proseStyle: ProseStyle;
  favoriteAuthors: string[];
};

export async function hasCompletedOnboarding(userId: string) {
  const prefs = await getLiteraryPreferences(userId);
  return prefs !== null;
}

export const getUserPreferenceRecord = cache(async (userId: string) => {
  const [prefs] = await db
    .select({
      primaryRole: userPreferences.primaryRole,
      favoriteGenres: userPreferences.favoriteGenres,
      proseStyle: userPreferences.proseStyle,
      favoriteAuthors: userPreferences.favoriteAuthors,
      completed: userPreferences.onboardingCompleted,
      dashboardNavSections: userPreferences.dashboardNavSections,
    })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  return prefs ?? null;
});

export const getLiteraryPreferences = cache(
  async (userId: string): Promise<LiteraryPreferences | null> => {
    const prefs = await getUserPreferenceRecord(userId);
    if (!prefs?.completed) return null;

    return {
      primaryRole: prefs.primaryRole,
      favoriteGenres: prefs.favoriteGenres,
      proseStyle: prefs.proseStyle,
      favoriteAuthors: prefs.favoriteAuthors,
    };
  },
);

export async function getStoredNavSections(userId: string): Promise<DashboardNavSections | null> {
  const prefs = await getUserPreferenceRecord(userId);
  return prefs?.dashboardNavSections ?? null;
}

import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import {
  normalizeDashboardNavSections,
  type DashboardNavSections,
} from "@/lib/dashboard/nav-sections";
import { getStoredNavSections } from "@/lib/onboarding";
import { db } from "@/src/db";
import { userPreferences } from "@/src/db/schema";

export async function getDashboardNavSections(
  userId?: string,
): Promise<DashboardNavSections> {
  const id = userId ?? (await auth())?.user?.id;
  if (!id) return normalizeDashboardNavSections(null);
  return normalizeDashboardNavSections(await getStoredNavSections(id));
}

export async function updateOwnedDashboardNavSections(sections: unknown) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return false;

  const next = normalizeDashboardNavSections(sections);
  const [updated] = await db
    .update(userPreferences)
    .set({ dashboardNavSections: next })
    .where(eq(userPreferences.userId, userId))
    .returning({ userId: userPreferences.userId });

  return Boolean(updated);
}

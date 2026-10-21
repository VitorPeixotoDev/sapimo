import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import {
  normalizeDashboardNavSections,
  type DashboardNavSections,
} from "@/lib/dashboard/nav-sections";
import { db } from "@/src/db";
import { userPreferences } from "@/src/db/schema";

export async function getDashboardNavSections(): Promise<DashboardNavSections> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return normalizeDashboardNavSections(null);

  const [row] = await db
    .select({ sections: userPreferences.dashboardNavSections })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  return normalizeDashboardNavSections(row?.sections);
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

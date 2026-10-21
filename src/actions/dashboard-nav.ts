"use server";

import { updateOwnedDashboardNavSections } from "@/lib/dashboard/nav-preference";
import type { DashboardNavSections } from "@/lib/dashboard/nav-sections";

export async function updateDashboardNavSections(sections: DashboardNavSections) {
  return updateOwnedDashboardNavSections(sections);
}

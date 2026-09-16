import type { PrimaryRole } from "@/src/db/schema";

export const DASHBOARD_SECTIONS = ["biblioteca", "originais"] as const;

export type DashboardSection = (typeof DASHBOARD_SECTIONS)[number];

export function defaultDashboardSection(role: PrimaryRole): DashboardSection {
  return role === "author" ? "originais" : "biblioteca";
}

export function parseDashboardSection(
  value: unknown,
  role: PrimaryRole,
): DashboardSection {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "originais" || raw === "biblioteca") return raw;
  return defaultDashboardSection(role);
}

export function dashboardSectionHref(
  section: DashboardSection,
  role: PrimaryRole,
) {
  if (section === defaultDashboardSection(role)) return "/dashboard";
  return `/dashboard?secao=${section}`;
}

export function prefersAuthorLayout(role: PrimaryRole) {
  return role === "author";
}

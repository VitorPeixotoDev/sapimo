import type { PrimaryRole } from "@/src/db/schema";

export const DASHBOARD_SECTIONS = ["biblioteca", "originais"] as const;

export type DashboardSection = (typeof DASHBOARD_SECTIONS)[number];

export const BIBLIOTECA_HREF = "/dashboard";
export const ORIGINAIS_HREF = "/dashboard/originais";
export const SITE_HREF = "/dashboard/site";

export function defaultDashboardSection(role: PrimaryRole): DashboardSection {
  return prefersAuthorLayout(role) ? "originais" : "biblioteca";
}

export function parseDashboardSection(value: unknown): DashboardSection | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "originais" || raw === "biblioteca") return raw;
  return null;
}

export function dashboardSectionHref(section: DashboardSection) {
  return section === "originais" ? ORIGINAIS_HREF : BIBLIOTECA_HREF;
}

export function dashboardHomeHref(role: PrimaryRole) {
  return dashboardSectionHref(defaultDashboardSection(role));
}

export function prefersAuthorLayout(role: PrimaryRole) {
  return role === "author";
}

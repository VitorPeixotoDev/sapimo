export const DASHBOARD_SECTIONS = ["biblioteca", "originais"] as const;

export type DashboardSection = (typeof DASHBOARD_SECTIONS)[number];

export function parseDashboardSection(value: unknown): DashboardSection {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "originais" ? "originais" : "biblioteca";
}

export const DASHBOARD_NAV_SECTIONS = ["presenca", "escrever", "ler"] as const;

export type DashboardNavSectionId = (typeof DASHBOARD_NAV_SECTIONS)[number];

export type DashboardNavSections = Record<DashboardNavSectionId, boolean>;

export const DEFAULT_DASHBOARD_NAV_SECTIONS: DashboardNavSections = {
  presenca: true,
  escrever: true,
  ler: true,
};

export function normalizeDashboardNavSections(value: unknown): DashboardNavSections {
  const source = isRecord(value) ? value : {};
  return {
    presenca: source.presenca !== false,
    escrever: source.escrever !== false,
    ler: source.ler !== false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

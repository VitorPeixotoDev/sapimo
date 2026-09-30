export const tastingCirculationStatuses = ["active", "review"] as const;

export type TastingCirculationStatus = (typeof tastingCirculationStatuses)[number];

export const TASTING_CIRCULATION_OPTIONS: readonly {
  id: TastingCirculationStatus;
  label: string;
}[] = [
  { id: "active", label: "Ativo" },
  { id: "review", label: "Em revisão" },
];

export function isTastingCirculationStatus(
  value: unknown,
): value is TastingCirculationStatus {
  return (
    typeof value === "string" &&
    (tastingCirculationStatuses as readonly string[]).includes(value)
  );
}

export const ZOOM_PRESETS = [
  { id: "fit", label: "Ajustar", value: "fit" as const },
  { id: "75", label: "75%", value: 0.75 },
  { id: "100", label: "100%", value: 1 },
  { id: "125", label: "125%", value: 1.25 },
  { id: "150", label: "150%", value: 1.5 },
] as const;

export type ZoomValue = "fit" | number;

export function zoomLabel(zoom: ZoomValue) {
  if (zoom === "fit") return "Ajustar";
  return `${Math.round(zoom * 100)}%`;
}

export function sameZoom(current: ZoomValue, next: ZoomValue) {
  if (current === "fit" || next === "fit") return current === next;
  return Math.abs(current - next) < 0.001;
}

import {
  MAX_TASTING_SYNOPSIS_CHARS,
  MIN_TASTING_SYNOPSIS_CHARS,
} from "@/lib/tasting/constants";

export function normalizeTastingSynopsis(value: string) {
  return value.trim();
}

export function tastingSynopsisIssue(value: string) {
  const text = normalizeTastingSynopsis(value);
  if (text.length < MIN_TASTING_SYNOPSIS_CHARS) {
    return `A contextualização precisa de pelo menos ${MIN_TASTING_SYNOPSIS_CHARS} caracteres.`;
  }
  if (text.length > MAX_TASTING_SYNOPSIS_CHARS) {
    return `A contextualização pode ter no máximo ${MAX_TASTING_SYNOPSIS_CHARS} caracteres.`;
  }
  return null;
}

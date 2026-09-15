export function normalizeLemma(value: string) {
  return value
    .trim()
    .replace(/^[“”"'«»]+|[“”"'«»]+$/g, "")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR");
}

export function isLookupTerm(value: string) {
  const normalized = normalizeLemma(value);
  return normalized.length >= 2 && normalized.length <= 48 && /[\p{L}]/u.test(normalized);
}

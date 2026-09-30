const STORAGE_KEY = "sapimo.session-vocabulary";

export function vocabularyKey(word: string) {
  return word.trim().toLocaleLowerCase("pt-BR");
}

export function vocabularyToken(value: string) {
  const trimmed = value.trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  if (trimmed.length < 2 || trimmed.length > 48) return null;
  if (!/^[\p{L}]+(?:['’][\p{L}]+)*(?:-[\p{L}]+)*$/u.test(trimmed)) return null;
  return trimmed;
}

export function loadSessionVocabulary() {
  if (typeof window === "undefined") return new Set<string>();

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(
      Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [],
    );
  } catch {
    return new Set<string>();
  }
}

export function clearSessionVocabulary() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // A sessão pode recusar armazenamento.
  }
}

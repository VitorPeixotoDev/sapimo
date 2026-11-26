export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;

export const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,29}$/;

/** Mantenha em sincronia com drizzle/0040_user_usernames.sql */
export const RESERVED_USERNAMES = new Set([
  "sapimo",
  "admin",
  "suporte",
  "support",
  "root",
  "system",
  "oficial",
  "null",
  "undefined",
  "api",
  "www",
]);

export function draftUsername(raw: string) {
  return raw
    .replace(/^@+/, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_+/, "")
    .slice(0, USERNAME_MAX);
}

export function canonicalizeUsername(raw: string) {
  return draftUsername(raw).replace(/_+$/g, "");
}

export function usernameError(username: string) {
  if (!username) return "Escolha um nome de usuário.";
  if (username.length < USERNAME_MIN) {
    return "O nome de usuário precisa de pelo menos 3 caracteres.";
  }
  if (!USERNAME_PATTERN.test(username)) {
    return "Use de 3 a 30 caracteres: comece com uma letra e use só letras minúsculas, números e _.";
  }
  if (RESERVED_USERNAMES.has(username)) {
    return "Esse nome de usuário não está disponível.";
  }
  return null;
}

export function isUniqueViolation(error: unknown) {
  const cause = error instanceof Error && "cause" in error ? String(error.cause) : "";
  const message = `${error instanceof Error ? error.message : String(error)} ${cause}`;
  return message.includes("23505") || message.toLowerCase().includes("duplicate");
}

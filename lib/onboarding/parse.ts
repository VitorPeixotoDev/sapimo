import {
  primaryRoles,
  proseStyles,
  type PrimaryRole,
  type ProseStyle,
} from "@/src/db/schema";

export function isPrimaryRole(value: string): value is PrimaryRole {
  return (primaryRoles as readonly string[]).includes(value);
}

export function isProseStyle(value: string): value is ProseStyle {
  return (proseStyles as readonly string[]).includes(value);
}

export function parsePreferenceList(
  formData: FormData,
  key: string,
  limit: number,
) {
  return formData
    .getAll(key)
    .map((value) => (typeof value === "string" ? value.trim().slice(0, 80) : ""))
    .filter(Boolean)
    .filter((value, index, all) => all.indexOf(value) === index)
    .slice(0, limit);
}

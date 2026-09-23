import { CLUB_NAME_MAX } from "@/lib/club/limits";

export function defaultCommunityName(authorName: string | null | undefined) {
  const name = authorName?.replace(/\s+/g, " ").trim() || "Autor";
  return `Comunidade ${name}`.slice(0, CLUB_NAME_MAX);
}

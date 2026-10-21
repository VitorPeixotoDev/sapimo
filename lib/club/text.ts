import {
  CLUB_CAPTION_MAX,
  CLUB_COMMENT_MAX,
  CLUB_NAME_MAX,
  CLUB_POST_MAX,
} from "@/lib/club/limits";

export function defaultClubName(authorName: string | null | undefined) {
  const name = authorName?.replace(/\s+/g, " ").trim() || "Autor";
  return `Clube ${name}`.slice(0, CLUB_NAME_MAX);
}

export function normalizeClubName(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, CLUB_NAME_MAX);
}

export function normalizeClubCaption(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function clubCaptionLengthError(value: string) {
  if (value.length > CLUB_CAPTION_MAX) {
    return `A legenda pode ter no máximo ${CLUB_CAPTION_MAX} caracteres.`;
  }
  return null;
}

export function normalizeClubPost(value: string) {
  return value.replace(/\r\n/g, "\n").trim();
}

export function clubPostLengthError(value: string) {
  if (value.length < 1) return "Escreva o texto da postagem.";
  if (value.length > CLUB_POST_MAX) {
    return `A postagem pode ter no máximo ${CLUB_POST_MAX} caracteres.`;
  }
  return null;
}

export function normalizeClubComment(value: string) {
  return value.replace(/\r\n/g, "\n").trim().slice(0, CLUB_COMMENT_MAX);
}

export function followersLabel(count: number) {
  return count === 1 ? "1 seguidor" : `${count} seguidores`;
}

export function formatClubDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

export function formatClubTime(iso: string, now = Date.now()) {
  const date = new Date(iso).getTime();
  const diff = Math.max(0, now - date);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return "agora";
  if (diff < hour) return `${Math.floor(diff / minute)} min`;
  if (diff < day) return `${Math.floor(diff / hour)} h`;
  if (diff < 7 * day) return `${Math.floor(diff / day)} d`;
  return formatClubDate(iso);
}

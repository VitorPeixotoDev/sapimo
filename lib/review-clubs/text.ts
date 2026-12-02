import {
  RESERVED_REVIEW_CLUB_SLUGS,
  REVIEW_CLUB_DESCRIPTION_MAX,
  REVIEW_CLUB_NAME_MAX,
  REVIEW_CLUB_SLUG_MAX,
  REVIEW_COMMENT_MAX,
  REVIEW_CONTENT_MAX,
  REVIEW_TITLE_MAX,
} from "@/lib/review-clubs/limits";

export function normalizeReviewClubName(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, REVIEW_CLUB_NAME_MAX);
}

export function reviewClubNameError(value: string) {
  if (value.length < 2) return "Dê um nome ao clube de resenhas.";
  if (value.length > REVIEW_CLUB_NAME_MAX) {
    return `O nome pode ter no máximo ${REVIEW_CLUB_NAME_MAX} caracteres.`;
  }
  return null;
}

export function normalizeReviewClubDescription(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, REVIEW_CLUB_DESCRIPTION_MAX);
}

export function reviewClubDescriptionError(value: string) {
  if (value.length > REVIEW_CLUB_DESCRIPTION_MAX) {
    return `A descrição pode ter no máximo ${REVIEW_CLUB_DESCRIPTION_MAX} caracteres.`;
  }
  return null;
}

export function slugifyReviewClubName(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  if (!base || RESERVED_REVIEW_CLUB_SLUGS.has(base)) return "clube";
  return base;
}

export function withReviewClubSlugSuffix(base: string, index: number) {
  if (index === 0) return base.slice(0, REVIEW_CLUB_SLUG_MAX);
  const suffix = `-${index + 1}`;
  return `${base.slice(0, REVIEW_CLUB_SLUG_MAX - suffix.length)}${suffix}`;
}

export function normalizeReviewTitle(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, REVIEW_TITLE_MAX);
}

export function reviewTitleError(value: string) {
  if (value.length < 2) return "Dê um título à resenha.";
  if (value.length > REVIEW_TITLE_MAX) {
    return `O título pode ter no máximo ${REVIEW_TITLE_MAX} caracteres.`;
  }
  return null;
}

export function normalizeReviewContent(value: string) {
  return value.replace(/\r\n/g, "\n").trim().slice(0, REVIEW_CONTENT_MAX);
}

export function reviewContentError(value: string) {
  if (value.length < 1) return "Escreva a resenha.";
  if (value.length > REVIEW_CONTENT_MAX) {
    return `A resenha pode ter no máximo ${REVIEW_CONTENT_MAX} caracteres.`;
  }
  return null;
}

export function normalizeReviewComment(value: string) {
  return value.replace(/\r\n/g, "\n").trim().slice(0, REVIEW_COMMENT_MAX);
}

export function reviewCommentError(value: string) {
  if (value.length < 1) return "Escreva um comentário.";
  if (value.length > REVIEW_COMMENT_MAX) {
    return `O comentário pode ter no máximo ${REVIEW_COMMENT_MAX} caracteres.`;
  }
  return null;
}

export function followersLabel(count: number) {
  return count === 1 ? "1 seguidor" : `${count} seguidores`;
}

export function reviewsLabel(count: number) {
  return count === 1 ? "1 resenha" : `${count} resenhas`;
}

export function commentsLabel(count: number) {
  if (count === 0) return "Sem comentários";
  if (count === 1) return "1 comentário";
  return `${count} comentários`;
}

export function lovesLabel(count: number) {
  return count === 1 ? "1 amei" : `${count} amei`;
}

export function reviewExcerpt(content: string, max = 180) {
  const flat = content.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max - 1).trimEnd()}…`;
}

export function formatReviewDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

export function wasReviewEdited(createdAt: string, updatedAt: string) {
  return new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 2_000;
}

export function likeContains(value: string) {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

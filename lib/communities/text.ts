import {
  COMMUNITY_DESCRIPTION_MAX,
  COMMUNITY_NAME_MAX,
  COMMUNITY_SLUG_MAX,
  REPLY_CONTENT_MAX,
  RESERVED_COMMUNITY_SLUGS,
  TOPIC_CONTENT_MAX,
  TOPIC_TITLE_MAX,
} from "@/lib/communities/limits";
import type { CommunityMemberRole } from "@/src/db/schema";

export function normalizeCommunityName(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, COMMUNITY_NAME_MAX);
}

export function communityNameError(value: string) {
  if (value.length < 2) return "Dê um nome à comunidade.";
  if (value.length > COMMUNITY_NAME_MAX) {
    return `O nome pode ter no máximo ${COMMUNITY_NAME_MAX} caracteres.`;
  }
  return null;
}

export function normalizeCommunityDescription(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, COMMUNITY_DESCRIPTION_MAX);
}

export function communityDescriptionError(value: string) {
  if (value.length > COMMUNITY_DESCRIPTION_MAX) {
    return `A descrição pode ter no máximo ${COMMUNITY_DESCRIPTION_MAX} caracteres.`;
  }
  return null;
}

export function slugifyCommunityName(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  if (!base || RESERVED_COMMUNITY_SLUGS.has(base)) return "comunidade";
  return base;
}

export function withSlugSuffix(base: string, index: number) {
  if (index === 0) return base.slice(0, COMMUNITY_SLUG_MAX);
  const suffix = `-${index + 1}`;
  return `${base.slice(0, COMMUNITY_SLUG_MAX - suffix.length)}${suffix}`;
}

export function normalizeTopicTitle(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, TOPIC_TITLE_MAX);
}

export function topicTitleError(value: string) {
  if (value.length < 2) return "Dê um título ao tópico.";
  if (value.length > TOPIC_TITLE_MAX) {
    return `O título pode ter no máximo ${TOPIC_TITLE_MAX} caracteres.`;
  }
  return null;
}

export function normalizeTopicContent(value: string) {
  return value.replace(/\r\n/g, "\n").trim().slice(0, TOPIC_CONTENT_MAX);
}

export function topicContentError(value: string) {
  if (value.length < 1) return "Escreva o texto do tópico.";
  if (value.length > TOPIC_CONTENT_MAX) {
    return `O texto pode ter no máximo ${TOPIC_CONTENT_MAX} caracteres.`;
  }
  return null;
}

export function normalizeReplyContent(value: string) {
  return value.replace(/\r\n/g, "\n").trim().slice(0, REPLY_CONTENT_MAX);
}

export function replyContentError(value: string) {
  if (value.length < 1) return "Escreva uma resposta.";
  if (value.length > REPLY_CONTENT_MAX) {
    return `A resposta pode ter no máximo ${REPLY_CONTENT_MAX} caracteres.`;
  }
  return null;
}

export function membersLabel(count: number) {
  return count === 1 ? "1 membro" : `${count} membros`;
}

export function topicsLabel(count: number) {
  return count === 1 ? "1 tópico" : `${count} tópicos`;
}

export function repliesLabel(count: number) {
  if (count === 0) return "Sem respostas";
  if (count === 1) return "1 resposta";
  return `${count} respostas`;
}

export function roleLabel(role: CommunityMemberRole) {
  if (role === "owner") return "Criador";
  if (role === "moderator") return "Moderador";
  return "Membro";
}

export function formatCommunityDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

export function wasEdited(createdAt: string, updatedAt: string) {
  return new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 2_000;
}

export function likeContains(value: string) {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

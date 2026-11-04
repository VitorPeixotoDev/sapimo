import { COMUNIDADES_HREF } from "@/lib/dashboard/section";

export const COMUNIDADES_NOVA_HREF = "/dashboard/comunidades/nova";

export function communityHref(slug: string) {
  return `${COMUNIDADES_HREF}/${slug}`;
}

export function newTopicHref(slug: string) {
  return `${communityHref(slug)}/novo`;
}

export function topicHref(slug: string, topicId: string) {
  return `${communityHref(slug)}/topico/${topicId}`;
}

export function replyGifSrc(replyId: string, updatedAt: string) {
  return `/api/communities/replies/${replyId}/gif?v=${new Date(updatedAt).getTime()}`;
}

export function editCommunityHref(slug: string) {
  return `${communityHref(slug)}/editar`;
}

export function exploreHref(query: string, filter: "todas" | "minhas") {
  const params = new URLSearchParams();
  const term = query.trim();
  if (term) params.set("q", term);
  if (filter === "minhas") params.set("filtro", "minhas");
  const search = params.toString();
  return search ? `${COMUNIDADES_HREF}?${search}` : COMUNIDADES_HREF;
}

export function communityCoverSrc(communityId: string, updatedAt: Date) {
  return `/api/communities/${communityId}/cover?v=${updatedAt.getTime()}`;
}

export function communityAvatarSrc(communityId: string, updatedAt: Date) {
  return `/api/communities/${communityId}/avatar?v=${updatedAt.getTime()}`;
}

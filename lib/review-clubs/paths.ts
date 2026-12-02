import { RESENHAS_HREF } from "@/lib/dashboard/section";
import type { ReviewClubExploreFilter } from "@/lib/review-clubs/types";

export const RESENHAS_NOVA_HREF = "/dashboard/resenhas/nova";

export function reviewClubHref(slug: string) {
  return `${RESENHAS_HREF}/${slug}`;
}

export function editReviewClubHref(slug: string) {
  return `${reviewClubHref(slug)}/editar`;
}

export function newReviewHref(slug: string) {
  return `${reviewClubHref(slug)}/nova`;
}

export function reviewHref(slug: string, reviewId: string) {
  return `${reviewClubHref(slug)}/resenha/${reviewId}`;
}

export function editReviewHref(slug: string, reviewId: string) {
  return `${reviewHref(slug, reviewId)}/editar`;
}

export function reviewCoverSrc(reviewId: string, updatedAt: Date | string) {
  const stamp = updatedAt instanceof Date ? updatedAt.getTime() : new Date(updatedAt).getTime();
  return `/api/resenhas/${reviewId}/cover?v=${stamp}`;
}

export function reviewClubCoverSrc(clubId: string, updatedAt: Date | string) {
  const stamp = updatedAt instanceof Date ? updatedAt.getTime() : new Date(updatedAt).getTime();
  return `/api/resenhas/clube/${clubId}/cover?v=${stamp}`;
}

export function reviewClubAvatarSrc(clubId: string, updatedAt: Date | string) {
  const stamp = updatedAt instanceof Date ? updatedAt.getTime() : new Date(updatedAt).getTime();
  return `/api/resenhas/clube/${clubId}/avatar?v=${stamp}`;
}

export function reviewClubsExploreHref(query: string, filter: ReviewClubExploreFilter) {
  const params = new URLSearchParams();
  const term = query.trim();
  if (term) params.set("q", term);
  if (filter === "minhas") params.set("filtro", "minhas");
  const search = params.toString();
  return search ? `${RESENHAS_HREF}?${search}` : RESENHAS_HREF;
}

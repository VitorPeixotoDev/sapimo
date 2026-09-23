export function clubAuthorHref(authorId: string) {
  return `/dashboard/clube/${authorId}`;
}

export function clubCoverSrc(postId: string, updatedAt: string) {
  return `/api/club/cover/${postId}?v=${new Date(updatedAt).getTime()}`;
}

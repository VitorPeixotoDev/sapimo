export const AUTHOR_PROFILE_PATH = "/dashboard/autor";

export function authorProfileHref(authorId: string) {
  return `${AUTHOR_PROFILE_PATH}/${authorId}`;
}

export function authorProfileFromFeedHref(authorId: string) {
  return `${authorProfileHref(authorId)}?origem=clubes`;
}

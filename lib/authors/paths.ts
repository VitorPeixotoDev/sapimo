export const AUTHOR_PROFILE_PATH = "/dashboard/autor";

export function authorProfileHref(authorId: string) {
  return `${AUTHOR_PROFILE_PATH}/${authorId}`;
}

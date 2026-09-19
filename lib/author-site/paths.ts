export const AUTHOR_SITE_BASE_PATH = "/autor";

export function authorSiteHref(slug: string) {
  return `${AUTHOR_SITE_BASE_PATH}/${slug}`;
}

export const REVIEW_CLUB_CREATE_LIMIT = 3;
export const REVIEW_CLUB_NAME_MAX = 80;
export const REVIEW_CLUB_DESCRIPTION_MAX = 500;
export const REVIEW_CLUB_SLUG_MAX = 80;
export const REVIEW_TITLE_MAX = 160;
export const REVIEW_CONTENT_MAX = 5_000;
export const REVIEW_COMMENT_MAX = 4_000;
export const REVIEW_CLUB_LIST_LIMIT = 48;
export const REVIEW_FEED_PAGE_SIZE = 20;
export const REVIEW_LIST_LIMIT = 80;
export const REVIEW_COMMENT_LIST_LIMIT = 300;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const RESERVED_REVIEW_CLUB_SLUGS = new Set(["nova"]);

export function isReviewClubId(value: string) {
  return UUID_PATTERN.test(value);
}

export function isReviewClubSlug(value: string) {
  return (
    value.length > 0 && value.length <= REVIEW_CLUB_SLUG_MAX && SLUG_PATTERN.test(value)
  );
}

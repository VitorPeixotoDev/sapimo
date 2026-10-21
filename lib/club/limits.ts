export const CLUB_NAME_MAX = 80;
export const CLUB_CAPTION_MAX = 160;
export const CLUB_POST_MAX = 280;
export const CLUB_COMMENT_MAX = 1_000;
export const CLUB_PAGE_SIZE = 20;
export const CLUB_COVER_DATA_URL_MAX = 400_000;

export const USER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUserId(value: string) {
  return USER_ID_PATTERN.test(value);
}

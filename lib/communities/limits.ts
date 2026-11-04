export const COMMUNITY_CREATE_LIMIT = 3;
export const COMMUNITY_CATEGORY_MIN = 1;
export const COMMUNITY_CATEGORY_MAX = 3;
export const COMMUNITY_CATEGORY_LABEL_MAX = 60;
export const COMMUNITY_NAME_MAX = 80;
export const COMMUNITY_DESCRIPTION_MAX = 500;
export const COMMUNITY_SLUG_MAX = 80;
export const TOPIC_TITLE_MAX = 160;
export const TOPIC_CONTENT_MAX = 8_000;
export const REPLY_CONTENT_MAX = 4_000;
export const REPLY_GIF_MAX_BYTES = 1_500_000;
export const COMMUNITY_LIST_LIMIT = 48;
export const TOPIC_LIST_LIMIT = 80;
export const REPLY_LIST_LIMIT = 300;
export const MEMBER_LIST_LIMIT = 100;
export const COMMUNITY_IMAGE_DATA_URL_MAX = 400_000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const RESERVED_COMMUNITY_SLUGS = new Set(["nova"]);

export function isCommunityId(value: string) {
  return UUID_PATTERN.test(value);
}

export function isCommunitySlug(value: string) {
  return value.length > 0 && value.length <= COMMUNITY_SLUG_MAX && SLUG_PATTERN.test(value);
}

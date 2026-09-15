export const AVATAR_EDGE = 96;
export const AVATAR_MAX_BYTES = 8_192;
export const AVATAR_MIME_WEBP = "image/webp";
export const AVATAR_MIME_JPEG = "image/jpeg";
export const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export function avatarSrc(userId: string, updatedAt: Date | number | string) {
  const stamp =
    updatedAt instanceof Date ? updatedAt.getTime() : new Date(updatedAt).getTime();
  return `/api/avatar/${userId}?v=${stamp}`;
}

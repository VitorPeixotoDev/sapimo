import {
  AVATAR_MAX_BYTES,
  AVATAR_MIME_JPEG,
  AVATAR_MIME_WEBP,
} from "@/lib/avatar/constants";

function startsWith(bytes: Uint8Array, signature: number[]) {
  return (
    bytes.length >= signature.length &&
    signature.every((value, index) => bytes[index] === value)
  );
}

export function detectAvatarMime(bytes: Uint8Array) {
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes.length >= 12 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return AVATAR_MIME_WEBP;
  }

  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return AVATAR_MIME_JPEG;
  }

  return null;
}

export function parseAvatarBytes(bytes: Uint8Array) {
  if (bytes.byteLength === 0) {
    return { error: "Escolha uma imagem para o perfil." };
  }

  if (bytes.byteLength > AVATAR_MAX_BYTES) {
    return { error: "A foto precisa ter menos de 8 KB depois da compressão." };
  }

  const mime = detectAvatarMime(bytes);
  if (!mime) {
    return { error: "Use uma foto em WebP ou JPEG." };
  }

  return { mime, bytes };
}

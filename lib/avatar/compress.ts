import {
  AVATAR_EDGE,
  AVATAR_MAX_BYTES,
  AVATAR_MIME_JPEG,
  AVATAR_MIME_WEBP,
} from "@/lib/avatar/constants";

const SIZES = [AVATAR_EDGE, 80, 64] as const;
const QUALITIES = [0.52, 0.4, 0.28] as const;

export async function compressAvatar(file: File) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;

  try {
    for (const size of SIZES) {
      for (const quality of QUALITIES) {
        const webp = await encodeSquare(
          bitmap,
          sx,
          sy,
          side,
          size,
          AVATAR_MIME_WEBP,
          quality,
        );
        if (webp && webp.size <= AVATAR_MAX_BYTES) {
          return toFile(webp, "avatar.webp");
        }

        const jpeg = await encodeSquare(
          bitmap,
          sx,
          sy,
          side,
          size,
          AVATAR_MIME_JPEG,
          quality,
        );
        if (jpeg && jpeg.size <= AVATAR_MAX_BYTES) {
          return toFile(jpeg, "avatar.jpg");
        }
      }
    }
  } finally {
    bitmap.close();
  }

  throw new Error("Não foi possível comprimir a foto o suficiente.");
}

async function encodeSquare(
  bitmap: ImageBitmap,
  sx: number,
  sy: number,
  side: number,
  size: number,
  mime: string,
  quality: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, mime, quality);
  });
}

function toFile(blob: Blob, name: string) {
  return new File([blob], name, { type: blob.type || AVATAR_MIME_WEBP });
}

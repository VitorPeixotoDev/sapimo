import {
  SITE_IMAGE_MAX_INPUT_BYTES,
  SITE_IMAGE_MIME_JPEG,
  SITE_IMAGE_MIME_WEBP,
  SITE_IMAGE_PRESETS,
  dataUrlByteLength,
  isRasterDataImageUrl,
  isWebpDataUrl,
  mapAuthorPageImages,
  type SiteImagePreset,
} from "@/lib/author-site/site-image";
import type { AuthorPageData } from "@/lib/author-site/page-data";

export async function compressSiteImage(
  source: File | Blob | string,
  preset: SiteImagePreset = "photo",
) {
  const config = SITE_IMAGE_PRESETS[preset];

  if (typeof source === "string") {
    if (!isRasterDataImageUrl(source)) return source;
    if (
      isWebpDataUrl(source) &&
      dataUrlByteLength(source) <= config.maxBytes
    ) {
      return source;
    }
  } else if (source.size > SITE_IMAGE_MAX_INPUT_BYTES) {
    throw new Error("A imagem é grande demais. Escolha um arquivo menor.");
  }

  const blob =
    typeof source === "string" ? await dataUrlToBlob(source) : source;
  const bitmap = await createImageBitmap(blob, {
    imageOrientation: "from-image",
  });

  try {
    const { width, height } = fitInside(bitmap.width, bitmap.height, config.maxEdge);
    const canvas = drawScaled(bitmap, width, height);
    const hasAlpha = sourceHasAlpha(blob.type);
    const encoded = await encodeCanvas(canvas, config, hasAlpha);
    if (!encoded) {
      throw new Error("Não foi possível otimizar esta imagem.");
    }
    return blobToDataUrl(encoded);
  } finally {
    bitmap.close();
  }
}

export async function compressAuthorPageImages(data: AuthorPageData) {
  return mapAuthorPageImages(data, (url, preset) =>
    compressSiteImage(url, preset),
  );
}

function sourceHasAlpha(mime: string) {
  return (
    mime === "image/png" ||
    mime === "image/webp" ||
    mime === "image/gif" ||
    mime === "image/avif"
  );
}

function fitInside(width: number, height: number, maxEdge: number) {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function drawScaled(bitmap: ImageBitmap, targetWidth: number, targetHeight: number) {
  let source: CanvasImageSource = bitmap;
  let width = bitmap.width;
  let height = bitmap.height;

  while (width / 2 >= targetWidth && height / 2 >= targetHeight) {
    width = Math.round(width / 2);
    height = Math.round(height / 2);
    source = blit(source, width, height);
  }

  return blit(source, targetWidth, targetHeight);
}

function blit(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Não foi possível otimizar esta imagem.");
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

async function encodeCanvas(
  canvas: HTMLCanvasElement,
  config: (typeof SITE_IMAGE_PRESETS)[SiteImagePreset],
  hasAlpha: boolean,
) {
  const edges = uniqueEdges(canvas.width, canvas.height, config);
  let best: Blob | null = null;

  for (const { width, height } of edges) {
    const frame =
      width === canvas.width && height === canvas.height
        ? canvas
        : blit(canvas, width, height);

    for (const quality of config.qualities) {
      const webp = await canvasToBlob(frame, SITE_IMAGE_MIME_WEBP, quality / 100);
      best = smallerBlob(best, webp);
      if (webp && webp.size <= config.maxBytes) return webp;

      if (!hasAlpha) {
        const jpeg = await canvasToBlob(
          frame,
          SITE_IMAGE_MIME_JPEG,
          quality / 100,
        );
        best = smallerBlob(best, jpeg);
        if (jpeg && jpeg.size <= config.maxBytes) return jpeg;
      }
    }
  }

  return best;
}

function uniqueEdges(
  width: number,
  height: number,
  config: (typeof SITE_IMAGE_PRESETS)[SiteImagePreset],
) {
  const longest = Math.max(width, height);
  const start = Math.min(longest, config.maxEdge);
  const targets = [
    start,
    Math.round(start * 0.82),
    Math.round(start * 0.68),
    config.minEdge,
  ];
  const seen = new Set<string>();
  const edges: { width: number; height: number }[] = [];

  for (const target of targets) {
    const next = fitInside(width, height, Math.max(config.minEdge, target));
    const key = `${next.width}x${next.height}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push(next);
  }

  return edges;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, mime, quality);
  });
}

function smallerBlob(current: Blob | null, next: Blob | null) {
  if (!next) return current;
  if (!current || next.size < current.size) return next;
  return current;
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(url: string) {
  const response = await fetch(url);
  return response.blob();
}

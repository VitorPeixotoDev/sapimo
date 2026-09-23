import sharp from "sharp";
import type { AuthorPageData } from "@/lib/author-site/page-data";
import {
  SITE_IMAGE_MIME_JPEG,
  SITE_IMAGE_MIME_WEBP,
  SITE_IMAGE_PRESETS,
  dataUrlByteLength,
  isRasterDataImageUrl,
  isWebpDataUrl,
  mapAuthorPageImages,
  type SiteImagePreset,
  type SiteImagePresetConfig,
} from "@/lib/author-site/site-image";

export async function optimizeAuthorPageImages(data: AuthorPageData) {
  return mapAuthorPageImages(data, optimizeSiteImageUrl);
}

export async function optimizeRasterImageDataUrl(
  url: string,
  preset: SiteImagePreset,
) {
  return optimizeSiteImageUrl(url, preset);
}

export function rasterDataUrlBytes(url: string) {
  return parseDataUrlBuffer(url);
}

async function optimizeSiteImageUrl(url: string, preset: SiteImagePreset) {
  if (!isRasterDataImageUrl(url)) return url;

  const config = SITE_IMAGE_PRESETS[preset];
  if (isWebpDataUrl(url) && dataUrlByteLength(url) <= config.maxBytes) {
    return url;
  }

  const parsed = parseDataUrlBuffer(url);
  if (!parsed) return url;

  try {
    const encoded = await encodeWithSharp(parsed.bytes, config);
    if (
      !encoded ||
      (encoded.bytes.byteLength >= parsed.bytes.byteLength &&
        parsed.mime === SITE_IMAGE_MIME_WEBP)
    ) {
      return url;
    }
    return `data:${encoded.mime};base64,${encoded.bytes.toString("base64")}`;
  } catch {
    return url;
  }
}

function parseDataUrlBuffer(url: string) {
  const comma = url.indexOf(",");
  if (comma < 0) return null;
  const header = url.slice(5, comma);
  const payload = url.slice(comma + 1);
  const mime = header.split(";")[0]?.trim() || "application/octet-stream";
  if (!header.includes(";base64")) return null;
  return { mime, bytes: new Uint8Array(Buffer.from(payload, "base64")) };
}

async function encodeWithSharp(
  input: Uint8Array,
  config: SiteImagePresetConfig,
) {
  const source = sharp(input, { failOn: "none", animated: false });
  const meta = await source.rotate().metadata();
  const hasAlpha = Boolean(meta.hasAlpha);
  const longest = Math.max(meta.width ?? 0, meta.height ?? 0) || config.maxEdge;
  const edges = uniqueEdges(longest, config);
  let best: { mime: string; bytes: Buffer } | null = null;

  for (const maxEdge of edges) {
    const pipeline = sharp(input, { failOn: "none", animated: false })
      .rotate()
      .resize({
        width: maxEdge,
        height: maxEdge,
        fit: "inside",
        withoutEnlargement: true,
      });

    for (const quality of config.qualities) {
      const webp = await pipeline
        .clone()
        .webp({
          quality,
          effort: 6,
          smartSubsample: true,
          alphaQuality: Math.min(100, quality + 4),
        })
        .toBuffer();
      best = smallerBuffer(best, webp, SITE_IMAGE_MIME_WEBP);
      if (webp.byteLength <= config.maxBytes) {
        return { mime: SITE_IMAGE_MIME_WEBP, bytes: webp };
      }

      if (!hasAlpha) {
        const jpeg = await pipeline
          .clone()
          .jpeg({
            quality,
            mozjpeg: true,
            progressive: true,
            chromaSubsampling: "4:2:0",
          })
          .toBuffer();
        best = smallerBuffer(best, jpeg, SITE_IMAGE_MIME_JPEG);
        if (jpeg.byteLength <= config.maxBytes) {
          return { mime: SITE_IMAGE_MIME_JPEG, bytes: jpeg };
        }
      }
    }
  }

  return best;
}

function uniqueEdges(longest: number, config: SiteImagePresetConfig) {
  const start = Math.min(longest, config.maxEdge);
  const values = [
    start,
    Math.round(start * 0.82),
    Math.round(start * 0.68),
    config.minEdge,
  ];
  return [...new Set(values.filter((value) => value >= config.minEdge))];
}

function smallerBuffer(
  current: { mime: string; bytes: Buffer } | null,
  next: Buffer,
  mime: string,
) {
  if (!current || next.byteLength < current.bytes.byteLength) {
    return { mime, bytes: next };
  }
  return current;
}

import {
  SITE_IMAGE_MIME_JPEG,
  SITE_IMAGE_MIME_WEBP,
  SITE_IMAGE_PRESETS,
  type SiteImagePreset,
} from "@/lib/author-site/site-image";
import { COMMUNITY_IMAGE_DATA_URL_MAX } from "@/lib/communities/limits";

export async function prepareCommunityImage(dataUrl: string, preset: SiteImagePreset) {
  if (
    !dataUrl.startsWith("data:image/") ||
    dataUrl.startsWith("data:image/svg") ||
    dataUrl.length > COMMUNITY_IMAGE_DATA_URL_MAX
  ) {
    return { ok: false as const, error: "Escolha uma imagem menor." };
  }

  const { optimizeRasterImageDataUrl, rasterDataUrlBytes } = await import(
    "@/lib/author-site/optimize-site-images"
  );
  const optimized = await optimizeRasterImageDataUrl(dataUrl, preset);
  const parsed = rasterDataUrlBytes(optimized);
  if (
    !parsed ||
    (parsed.mime !== SITE_IMAGE_MIME_WEBP && parsed.mime !== SITE_IMAGE_MIME_JPEG) ||
    parsed.bytes.byteLength > SITE_IMAGE_PRESETS[preset].maxBytes
  ) {
    return { ok: false as const, error: "Não foi possível otimizar a imagem." };
  }

  return { ok: true as const, bytes: parsed.bytes, mime: parsed.mime };
}

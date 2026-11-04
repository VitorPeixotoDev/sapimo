import { REPLY_GIF_MAX_BYTES } from "@/lib/communities/limits";

const GIF_DATA_URL_MAX = Math.ceil(REPLY_GIF_MAX_BYTES / 3) * 4 + 32;

export function parseReplyGif(dataUrl: string) {
  if (!dataUrl.startsWith("data:image/gif") || dataUrl.length > GIF_DATA_URL_MAX) {
    return { ok: false as const, error: gifError(dataUrl.length > GIF_DATA_URL_MAX) };
  }

  const encoded = dataUrl.slice(dataUrl.indexOf(",") + 1).replace(/\s/g, "");
  const bytes = Uint8Array.from(Buffer.from(encoded, "base64"));
  const header = Buffer.from(bytes.subarray(0, 6)).toString("ascii");
  if (
    bytes.byteLength < 6 ||
    bytes.byteLength > REPLY_GIF_MAX_BYTES ||
    (header !== "GIF87a" && header !== "GIF89a")
  ) {
    return {
      ok: false as const,
      error: gifError(bytes.byteLength > REPLY_GIF_MAX_BYTES),
    };
  }

  return { ok: true as const, bytes, mime: "image/gif" };
}

function gifError(tooLarge: boolean) {
  return tooLarge
    ? "Este GIF é grande demais. O limite é 1,5 MB."
    : "Escolha um arquivo GIF.";
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const COVER_WIDTH = 1200;
const COVER_HEIGHT = 630;
const AVATAR_PATH = /^\/api\/avatar\/([0-9a-f-]{36})(?:\?.*)?$/i;

export async function renderAuthorShareCover(source: string) {
  const bytes = await loadPortraitBytes(source);
  if (!bytes) return null;

  try {
    const cover = await sharp(bytes, { failOn: "none", animated: false })
      .rotate()
      .resize(COVER_WIDTH, COVER_HEIGHT, {
        fit: "cover",
        position: "attention",
      })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return new Uint8Array(cover);
  } catch {
    return null;
  }
}

async function loadPortraitBytes(source: string) {
  const value = source.trim();
  if (!value) return null;
  if (value.startsWith("data:image/")) return dataUrlBytes(value);

  const avatarId = value.match(AVATAR_PATH)?.[1];
  if (avatarId) {
    const { getAvatarRecord } = await import("@/lib/avatar/dal");
    const avatar = await getAvatarRecord(avatarId);
    return avatar ? new Uint8Array(avatar.bytes) : null;
  }

  if (value.startsWith("/")) return publicFileBytes(value);
  if (value.startsWith("https://")) return remoteBytes(value);
  return null;
}

function dataUrlBytes(url: string) {
  const comma = url.indexOf(",");
  if (comma < 0 || !url.slice(0, comma).includes(";base64")) return null;
  const mime = url.slice(5, comma).split(";")[0] ?? "";
  if (!mime.startsWith("image/") || mime.includes("svg")) return null;
  return new Uint8Array(Buffer.from(url.slice(comma + 1), "base64"));
}

async function publicFileBytes(urlPath: string) {
  const relative = urlPath.split("?")[0] ?? "";
  if (!relative.startsWith("/") || relative.includes("\0")) return null;
  const root = path.resolve(process.cwd(), "public");
  const file = path.resolve(root, `.${relative}`);
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) return null;
  try {
    return new Uint8Array(await readFile(file));
  } catch {
    return null;
  }
}

async function remoteBytes(url: string) {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || isPrivateHost(parsed.hostname)) return null;

  try {
    const response = await fetch(parsed, {
      redirect: "error",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.startsWith("image/") || type.includes("svg")) return null;
    const length = Number(response.headers.get("content-length") ?? 0);
    if (length > 8_000_000) return null;
    const buffer = new Uint8Array(await response.arrayBuffer());
    if (buffer.byteLength > 8_000_000) return null;
    return buffer;
  } catch {
    return null;
  }
}

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    return true;
  }
  if (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) {
    return true;
  }
  const parts = host.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) return false;
  const [a, b] = parts;
  return (
    a === 10 ||
    a === 127 ||
    a === 0 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

import { getClubBannerRecord } from "@/lib/club/dal";
import { isUserId } from "@/lib/club/limits";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ authorId: string }> },
) {
  const { authorId } = await params;
  if (!isUserId(authorId)) {
    return new Response(null, { status: 404 });
  }

  const cover = await getClubBannerRecord(authorId);
  if (!cover) {
    return new Response(null, { status: 404 });
  }

  const stamp = String(cover.updatedAt.getTime());
  if (request.headers.get("if-none-match") === stamp) {
    return new Response(null, { status: 304 });
  }

  return new Response(Buffer.from(cover.bytes), {
    headers: {
      "Content-Type": cover.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: stamp,
      "Content-Length": String(cover.bytes.byteLength),
    },
  });
}

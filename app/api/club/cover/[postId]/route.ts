import { getClubCoverRecord } from "@/lib/club/dal";
import { isUserId } from "@/lib/club/limits";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const { postId } = await params;
  if (!isUserId(postId)) {
    return new Response(null, { status: 404 });
  }

  const cover = await getClubCoverRecord(postId);
  if (!cover) {
    return new Response(null, { status: 404 });
  }

  const stamp = String(cover.updatedAt.getTime());
  const incoming = request.headers.get("if-none-match");
  if (incoming === stamp) {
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

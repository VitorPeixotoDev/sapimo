import { getReplyGif } from "@/lib/communities/dal";
import { isCommunityId } from "@/lib/communities/limits";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isCommunityId(id)) return new Response(null, { status: 404 });

  const gif = await getReplyGif(id);
  if (!gif) return new Response(null, { status: 404 });

  const stamp = String(gif.updatedAt.getTime());
  if (request.headers.get("if-none-match") === stamp) {
    return new Response(null, { status: 304 });
  }

  return new Response(Buffer.from(gif.bytes), {
    headers: {
      "Content-Type": gif.mime,
      "Cache-Control": "private, max-age=31536000, immutable",
      ETag: stamp,
      "Content-Length": String(gif.bytes.byteLength),
    },
  });
}

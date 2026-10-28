import { getCommunityAvatar } from "@/lib/communities/dal";
import { isCommunityId } from "@/lib/communities/limits";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isCommunityId(id)) return new Response(null, { status: 404 });

  const avatar = await getCommunityAvatar(id);
  if (!avatar) return new Response(null, { status: 404 });

  const stamp = String(avatar.updatedAt.getTime());
  if (request.headers.get("if-none-match") === stamp) {
    return new Response(null, { status: 304 });
  }

  return new Response(Buffer.from(avatar.bytes), {
    headers: {
      "Content-Type": avatar.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: stamp,
      "Content-Length": String(avatar.bytes.byteLength),
    },
  });
}

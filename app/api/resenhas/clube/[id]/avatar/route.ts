import { getReviewClubAvatar } from "@/lib/review-clubs/dal";
import { isReviewClubId } from "@/lib/review-clubs/limits";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isReviewClubId(id)) return new Response(null, { status: 404 });

  const avatar = await getReviewClubAvatar(id);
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

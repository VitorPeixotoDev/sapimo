import { getReviewClubCover } from "@/lib/review-clubs/dal";
import { isReviewClubId } from "@/lib/review-clubs/limits";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isReviewClubId(id)) return new Response(null, { status: 404 });

  const cover = await getReviewClubCover(id);
  if (!cover) return new Response(null, { status: 404 });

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

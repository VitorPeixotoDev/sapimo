import { isUserId } from "@/lib/club/limits";
import { getPublicShopCover } from "@/lib/shop/dal";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await params;
  if (!isUserId(bookId)) {
    return new Response(null, { status: 404 });
  }

  const cover = await getPublicShopCover(bookId);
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
      "Cache-Control": "public, max-age=86400",
      ETag: stamp,
      "Content-Length": String(cover.bytes.byteLength),
    },
  });
}

import { getAvatarRecord } from "@/lib/avatar/dal";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return new Response(null, { status: 404 });
  }

  const avatar = await getAvatarRecord(userId);
  if (!avatar) {
    return new Response(null, { status: 404 });
  }

  const stamp = String(avatar.updatedAt.getTime());
  const incoming = request.headers.get("if-none-match");
  if (incoming === stamp) {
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

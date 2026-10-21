import { renderAuthorShareCover } from "@/lib/author-site/cover-image";
import { getPublishedAuthorSiteBySlug } from "@/lib/author-site/dal";
import { authorProfilePortrait } from "@/lib/author-site/portrait";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const site = await getPublishedAuthorSiteBySlug(slug);
  const portrait = site ? authorProfilePortrait(site.pageData) : "";
  const cover = portrait ? await renderAuthorShareCover(portrait) : null;
  if (!cover) return new Response(null, { status: 404 });

  return new Response(cover, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=300",
      "Content-Length": String(cover.byteLength),
    },
  });
}

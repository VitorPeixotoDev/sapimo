import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AuthorSiteView } from "@/components/author-site/author-site-view";
import { getPublishedAuthorSiteBySlug } from "@/lib/author-site/dal";
import { listFeaturedReaderComments } from "@/lib/author-site/reader-comments";
import { authorSiteHref } from "@/lib/author-site/paths";
import {
  authorProfilePortrait,
  authorSiteDisplayName,
} from "@/lib/author-site/portrait";
import { authorProfileHref } from "@/lib/authors/paths";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/autor/[slug]">) {
  const { slug } = await params;
  const site = await getPublishedAuthorSiteBySlug(slug);
  if (!site) {
    return {
      title: "Autor · SAPIMO",
      robots: { index: false, follow: false },
    };
  }

  const name = authorSiteDisplayName(site.pageData);
  const description = site.pageData.hero.bio.replace(/\s+/g, " ").trim();
  const origin = await requestOrigin();
  const portrait = authorProfilePortrait(site.pageData);
  const image = portrait
    ? `${origin}${authorSiteHref(slug)}/capa?v=${site.updatedAt.getTime()}`
    : undefined;

  return {
    metadataBase: new URL(origin),
    title: `${name} · SAPIMO`,
    description,
    openGraph: {
      title: name,
      description,
      url: `${origin}${authorSiteHref(slug)}`,
      type: "profile",
      images: image ? [{ url: image, width: 1200, height: 630, alt: name }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function PublicAuthorSitePage({
  params,
  searchParams,
}: PageProps<"/autor/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;
  const site = await getPublishedAuthorSiteBySlug(slug);

  if (!site) {
    notFound();
  }

  const comments = await listFeaturedReaderComments(site.userId);

  const origem = Array.isArray(query.origem) ? query.origem[0] : query.origem;
  const fromProfile = origem === "perfil";

  return (
    <AuthorSiteView
      data={site.pageData}
      sharePath={authorSiteHref(slug)}
      returnToProfile={fromProfile ? authorProfileHref(site.userId) : null}
      comments={comments}
    />
  );
}

async function requestOrigin() {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

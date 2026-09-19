import { notFound } from "next/navigation";
import { AuthorSiteView } from "@/components/author-site/author-site-view";
import { getPublishedAuthorSiteBySlug } from "@/lib/author-site/dal";

export const dynamic = "force-dynamic";

function displayName(name: string) {
  return name.replace(/\n/g, " ").trim() || "Autor";
}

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

  const name = displayName(
    site.pageData.header.authorName || site.pageData.hero.name,
  );
  return {
    title: `${name} · SAPIMO`,
  };
}

export default async function PublicAuthorSitePage({
  params,
}: PageProps<"/autor/[slug]">) {
  const { slug } = await params;
  const site = await getPublishedAuthorSiteBySlug(slug);

  if (!site) {
    notFound();
  }

  return <AuthorSiteView data={site.pageData} />;
}

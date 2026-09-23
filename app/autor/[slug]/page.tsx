import { notFound } from "next/navigation";
import { AuthorSiteView } from "@/components/author-site/author-site-view";
import { getPublishedAuthorSiteBySlug } from "@/lib/author-site/dal";
import { authorProfileHref } from "@/lib/authors/paths";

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
  searchParams,
}: PageProps<"/autor/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;
  const site = await getPublishedAuthorSiteBySlug(slug);

  if (!site) {
    notFound();
  }

  const origem = Array.isArray(query.origem) ? query.origem[0] : query.origem;
  const fromProfile = origem === "perfil";

  return (
    <AuthorSiteView
      data={site.pageData}
      returnToProfile={fromProfile ? authorProfileHref(site.userId) : null}
    />
  );
}

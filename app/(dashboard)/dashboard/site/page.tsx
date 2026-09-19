import { AuthorPageBuilder } from "@/components/author-site/author-page-builder";
import { getOwnedAuthorSite } from "@/lib/author-site/dal";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Meu Site · SAPIMO",
};

export default async function AuthorSitePage() {
  const { userId, user } = await requireAuthorWorkspace();
  const published = await getOwnedAuthorSite(userId).catch(() => null);

  return (
    <AuthorPageBuilder
      userId={userId}
      authorName={user.name ?? "Autor"}
      authorImage={user.image ?? null}
      publishedSlug={published?.slug ?? null}
      publishedPage={published?.pageData ?? null}
    />
  );
}

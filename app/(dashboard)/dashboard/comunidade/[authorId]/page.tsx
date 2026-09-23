import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CommunityView } from "@/components/community/community-view";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getPublicAuthor } from "@/lib/authors/dal";
import { getAuthorCommunity } from "@/lib/community/dal";
import { authorProfileHref } from "@/lib/authors/paths";
import { isUserId } from "@/lib/club/limits";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/comunidade/[authorId]">) {
  const { authorId } = await params;
  const community = isUserId(authorId) ? await getAuthorCommunity(authorId) : null;
  return {
    title: community ? `${community.name} · SAPIMO` : "Comunidade · SAPIMO",
  };
}

export default async function AuthorCommunityPage({
  params,
}: PageProps<"/dashboard/comunidade/[authorId]">) {
  const { authorId } = await params;
  if (!isUserId(authorId)) notFound();

  const [viewer, community, author] = await Promise.all([
    requireDashboardViewer(),
    getAuthorCommunity(authorId),
    getPublicAuthor(authorId),
  ]);

  if (!community || !author) notFound();

  return (
    <DashboardShell user={viewer.user} preferences={viewer.preferences} section="biblioteca">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-0 md:py-0">
        <Link
          href={authorProfileHref(authorId)}
          className="inline-flex w-fit items-center gap-2 rounded-2xl border border-white/50 bg-white/50 px-3 py-2 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/80"
        >
          <ArrowLeft className="size-4" strokeWidth={1.6} />
          Voltar ao perfil
        </Link>
        <CommunityView name={community.name} authorName={author.name} />
      </div>
    </DashboardShell>
  );
}

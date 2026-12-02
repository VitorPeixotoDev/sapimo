import { AuthorShop } from "@/components/shop/author-shop";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import { redirectUnlessSubscriberAuthor } from "@/lib/subscription/author-access";
import { listOwnedShopBooks } from "@/lib/shop/dal";

export const metadata = {
  title: "Loja do Autor · Sapimo",
};

export default async function AuthorShopPage() {
  const viewer = await requireAuthorWorkspace();
  await redirectUnlessSubscriberAuthor(viewer.userId);
  const books = await listOwnedShopBooks();

  return (
    <DashboardShell
      user={viewer.user}
      preferences={viewer.preferences}
      section="loja"
    >
      <div className="px-4 py-6 md:px-0 md:py-0">
        <AuthorShop books={books} />
        <div
          aria-hidden
          className="h-[calc(8.5rem+env(safe-area-inset-bottom))] md:hidden"
        />
      </div>
    </DashboardShell>
  );
}

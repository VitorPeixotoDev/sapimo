import { CartScreen } from "@/components/dashboard/cart-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";
import { listCatalogShopBooks } from "@/lib/shop/dal";

export const metadata = {
  title: "Carrinho · SAPIMO",
};

export default async function CartPage() {
  const viewer = await requireDashboardViewer();
  const books = await listCatalogShopBooks();

  return (
    <DashboardShell
      user={viewer.user}
      preferences={viewer.preferences}
      section="carrinho"
    >
      <CartScreen
        books={books}
        user={viewer.user}
        preferences={viewer.preferences}
      />
    </DashboardShell>
  );
}

import { formatBrl } from "@/lib/shop/channels";
import { synopsisLines } from "@/lib/shop/synopsis";

export function shopShareText(book: {
  subtitle: string;
  priceCents: number | null;
  synopsis: string;
}) {
  const price = book.priceCents == null ? "" : `R$ ${formatBrl(book.priceCents)}`;
  return [book.subtitle.trim(), price, ...synopsisLines(book.synopsis, 5)]
    .filter(Boolean)
    .join("\n");
}

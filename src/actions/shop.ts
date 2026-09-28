"use server";

import { revalidatePath } from "next/cache";
import { LOJA_HREF } from "@/lib/dashboard/section";
import { shopBookHref } from "@/lib/shop/paths";
import {
  deleteOwnedShopBook as deleteOwnedShopBookRecord,
  listPublicShopBooks,
  saveOwnedShopBook as saveOwnedShopBookRecord,
} from "@/lib/shop/dal";
import type { ShopBook, ShopBookInput, ShopSaveResult } from "@/lib/shop/types";

function refreshShop(bookId?: string) {
  revalidatePath(LOJA_HREF);
  if (bookId) revalidatePath(shopBookHref(bookId));
}

export async function saveOwnedShopBook(
  input: ShopBookInput,
): Promise<ShopSaveResult> {
  const result = await saveOwnedShopBookRecord(input);
  if (result.ok) refreshShop(result.book.id);
  return result;
}

export async function listAuthorShopBooks(authorId: string): Promise<ShopBook[]> {
  return listPublicShopBooks(authorId);
}

export async function deleteOwnedShopBook(bookId: string) {
  const ok = await deleteOwnedShopBookRecord(bookId);
  if (ok) refreshShop();
  return { ok };
}

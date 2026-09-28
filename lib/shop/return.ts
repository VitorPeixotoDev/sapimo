const SHOP_RETURN_KEY = "sapimo:author-shop-return";

export type ShopReturn = {
  authorId: string;
  authorName?: string;
};

export function rememberShopReturn(value: ShopReturn) {
  sessionStorage.setItem(SHOP_RETURN_KEY, JSON.stringify(value));
}

export function takeShopReturn(authorId: string): ShopReturn | null {
  const raw = sessionStorage.getItem(SHOP_RETURN_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ShopReturn;
    if (!parsed || parsed.authorId !== authorId) return null;
    sessionStorage.removeItem(SHOP_RETURN_KEY);
    return parsed;
  } catch {
    sessionStorage.removeItem(SHOP_RETURN_KEY);
    return null;
  }
}

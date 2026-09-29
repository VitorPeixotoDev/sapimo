import type { ShopChannelKind } from "@/lib/shop/channels";

export type ShopLinkChannel = {
  kind: Exclude<ShopChannelKind, "autografado">;
  url: string;
};

export type ShopAutographChannel = {
  kind: "autografado";
  whatsapp: string;
  priceCents: number;
};

export type ShopChannel = ShopLinkChannel | ShopAutographChannel;

export type ShopBook = {
  id: string;
  title: string;
  subtitle: string;
  synopsis: string;
  pageCount: number | null;
  isbn: string;
  priceCents: number | null;
  hasCover: boolean;
  updatedAt: string;
  channels: ShopChannel[];
};

export type CatalogShopBook = ShopBook & {
  authorId: string;
  authorName: string;
};

export type ShopCoverInput =
  | { type: "keep" }
  | { type: "remove" }
  | { type: "replace"; dataUrl: string };

export type ShopChannelInput =
  | { kind: Exclude<ShopChannelKind, "autografado">; url: string }
  | { kind: "autografado"; whatsapp: string; price: string };

export type ShopBookInput = {
  id?: string;
  title: string;
  subtitle: string;
  synopsis: string;
  pages: string;
  isbn: string;
  price: string;
  cover: ShopCoverInput;
  channels: ShopChannelInput[];
};

export type ShopSaveResult =
  | { ok: true; book: ShopBook }
  | { ok: false; error: string };

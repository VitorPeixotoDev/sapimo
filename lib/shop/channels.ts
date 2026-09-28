export const shopChannelKinds = [
  "amazon_kindle",
  "amazon_fisico",
  "kobo",
  "google_play",
  "apple_books",
  "uiclap",
  "clube_de_autores",
  "autografado",
] as const;

export type ShopChannelKind = (typeof shopChannelKinds)[number];

export type ShopLinkKind = Exclude<ShopChannelKind, "autografado">;

export type ShopChannelGroupId = "amazon" | "digital" | "pod" | "direct";

export const SHOP_CHANNEL_GROUPS: readonly {
  id: ShopChannelGroupId;
  title: string;
}[] = [
  { id: "amazon", title: "Amazon" },
  { id: "digital", title: "Kobo, Google Play e Apple Books" },
  { id: "pod", title: "Impressão sob demanda" },
  { id: "direct", title: "Direto com o autor" },
];

export const SHOP_CHANNEL_OPTIONS: readonly {
  kind: ShopChannelKind;
  label: string;
  hint: string;
  group: ShopChannelGroupId;
}[] = [
  {
    kind: "amazon_kindle",
    label: "Amazon Kindle",
    hint: "Cole a URL do eBook",
    group: "amazon",
  },
  {
    kind: "amazon_fisico",
    label: "Amazon Físico",
    hint: "Cole a URL do impresso",
    group: "amazon",
  },
  {
    kind: "kobo",
    label: "Kobo",
    hint: "Cole a URL da loja",
    group: "digital",
  },
  {
    kind: "google_play",
    label: "Google Play",
    hint: "Cole a URL da loja",
    group: "digital",
  },
  {
    kind: "apple_books",
    label: "Apple Books",
    hint: "Cole a URL da loja",
    group: "digital",
  },
  {
    kind: "uiclap",
    label: "UICLAP",
    hint: "Cole a URL da página",
    group: "pod",
  },
  {
    kind: "clube_de_autores",
    label: "Clube de Autores",
    hint: "Cole a URL da página",
    group: "pod",
  },
  {
    kind: "autografado",
    label: "Exemplar Autografado",
    hint: "WhatsApp / PIX",
    group: "direct",
  },
];

const OPTION_BY_KIND = new Map(
  SHOP_CHANNEL_OPTIONS.map((option) => [option.kind, option]),
);

export function isShopChannelKind(value: unknown): value is ShopChannelKind {
  return (
    typeof value === "string" &&
    (shopChannelKinds as readonly string[]).includes(value)
  );
}

export function shopChannelOption(kind: ShopChannelKind) {
  const option = OPTION_BY_KIND.get(kind);
  if (!option) throw new Error(`Canal desconhecido: ${kind}`);
  return option;
}

export function isAutographKind(
  kind: ShopChannelKind,
): kind is "autografado" {
  return kind === "autografado";
}

export function parseSaleUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function parseBrlToCents(value: string): number | null {
  const cleaned = value
    .trim()
    .replace(/^R\$\s*/i, "")
    .replace(/\s/g, "");
  if (!cleaned) return null;

  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) return null;
  return Math.round(amount * 100);
}

export function formatBrl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function normalizeWhatsapp(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (!digits) return null;
  if (!(digits.startsWith("55") && digits.length >= 12)) {
    if (digits.length === 10 || digits.length === 11) {
      digits = `55${digits}`;
    } else {
      return null;
    }
  }
  if (digits.length < 12 || digits.length > 13) return null;
  return digits;
}

export function formatWhatsapp(digits: string) {
  const local = digits.startsWith("55") ? digits.slice(2) : digits;
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return digits;
}

export function autographMessage(title: string, priceLabel: string) {
  const book = title.trim().replace(/\s+/g, " ");
  return `Olá! Vi o livro ${book} na Sapimo e quero um exemplar autografado por R$ ${priceLabel}!`;
}

export function autographCheckoutUrl(
  whatsappDigits: string,
  title: string,
  priceLabel: string,
) {
  return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    autographMessage(title, priceLabel),
  )}`;
}

export const AUTHOR_SITE_PRESS_KINDS = ["materia", "imagem", "texto"] as const;

export type AuthorSitePressKind = (typeof AUTHOR_SITE_PRESS_KINDS)[number];

export type AuthorSitePressItem = {
  id: string;
  kind: AuthorSitePressKind;
  title: string;
  source: string;
  href: string;
  image: string;
  text: string;
};

export const AUTHOR_SITE_PRESS_META: Record<
  AuthorSitePressKind,
  { label: string; addLabel: string }
> = {
  materia: { label: "Matéria", addLabel: "Matéria" },
  imagem: { label: "Imagem", addLabel: "Imagem" },
  texto: { label: "Texto", addLabel: "Texto" },
};

const MAX_PRESS_ITEMS = 12;

export function emptyAuthorSitePressItem(kind: AuthorSitePressKind): AuthorSitePressItem {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${kind}-${Date.now()}`;
  return {
    id,
    kind,
    title: AUTHOR_SITE_PRESS_META[kind].label,
    source: "",
    href: "",
    image: "",
    text: "",
  };
}

export function isAuthorSitePressKind(value: string): value is AuthorSitePressKind {
  return (AUTHOR_SITE_PRESS_KINDS as readonly string[]).includes(value);
}

export function authorPressHref(raw: string) {
  const value = raw.trim();
  if (!/^https?:\/\//i.test(value)) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

export function canAddAuthorPressItem(count: number) {
  return count < MAX_PRESS_ITEMS;
}

export function authorPressItemLimit() {
  return MAX_PRESS_ITEMS;
}

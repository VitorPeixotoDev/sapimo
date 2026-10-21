export const AUTHOR_SITE_LINK_KINDS = [
  "instagram",
  "facebook",
  "x",
  "youtube",
  "tiktok",
  "linkedin",
  "threads",
  "whatsapp",
  "telegram",
  "email",
  "phone",
  "website",
  "spotify",
  "goodreads",
  "skoob",
  "substack",
  "amazon",
  "linktree",
  "custom",
] as const;

export type AuthorSiteLinkKind = (typeof AUTHOR_SITE_LINK_KINDS)[number];

export type AuthorSiteLink = {
  id: string;
  kind: AuthorSiteLinkKind;
  label: string;
  href: string;
  enabled: boolean;
};

export type AuthorSiteLinks = {
  showIcons: boolean;
  showTree: boolean;
  treeTitle: string;
  treeSubtitle: string;
  items: AuthorSiteLink[];
};

export const AUTHOR_SITE_LINK_META: Record<
  AuthorSiteLinkKind,
  { label: string; placeholder: string }
> = {
  instagram: {
    label: "Instagram",
    placeholder: "https://instagram.com/seuuser ou @seuuser",
  },
  facebook: {
    label: "Facebook",
    placeholder: "https://facebook.com/suapagina",
  },
  x: { label: "X", placeholder: "https://x.com/seuuser ou @seuuser" },
  youtube: {
    label: "YouTube",
    placeholder: "https://youtube.com/@seucanal",
  },
  tiktok: {
    label: "TikTok",
    placeholder: "https://www.tiktok.com/@seuuser",
  },
  linkedin: {
    label: "LinkedIn",
    placeholder: "https://www.linkedin.com/in/seuuser",
  },
  threads: {
    label: "Threads",
    placeholder: "https://www.threads.net/@seuuser",
  },
  whatsapp: { label: "WhatsApp", placeholder: "5511999999999" },
  telegram: { label: "Telegram", placeholder: "https://t.me/seuuser" },
  email: { label: "E-mail", placeholder: "voce@email.com" },
  phone: { label: "Telefone", placeholder: "+55 11 90000-0000" },
  website: { label: "Site", placeholder: "https://seusite.com" },
  spotify: { label: "Spotify", placeholder: "https://open.spotify.com/artist/..." },
  goodreads: {
    label: "Goodreads",
    placeholder: "https://www.goodreads.com/author/show/...",
  },
  skoob: {
    label: "Skoob",
    placeholder: "https://www.skoob.com.br/usuario/...",
  },
  substack: {
    label: "Substack",
    placeholder: "https://substack.com/@seuuser",
  },
  amazon: { label: "Amazon", placeholder: "https://www.amazon.com.br/..." },
  linktree: { label: "Linktree", placeholder: "https://linktr.ee/seuuser" },
  custom: { label: "Outro link", placeholder: "https://..." },
};

const PROFILE_HOST: Partial<Record<AuthorSiteLinkKind, string>> = {
  instagram: "https://instagram.com/",
  facebook: "https://facebook.com/",
  x: "https://x.com/",
  youtube: "https://www.youtube.com/@",
  tiktok: "https://www.tiktok.com/@",
  linkedin: "https://www.linkedin.com/in/",
  threads: "https://www.threads.net/@",
  telegram: "https://t.me/",
  spotify: "https://open.spotify.com/",
  goodreads: "https://www.goodreads.com/",
  skoob: "https://www.skoob.com.br/usuario/",
  substack: "https://substack.com/@",
  linktree: "https://linktr.ee/",
};

export function isAuthorSiteLinkKind(value: string): value is AuthorSiteLinkKind {
  return (AUTHOR_SITE_LINK_KINDS as readonly string[]).includes(value);
}

export function defaultAuthorSiteLinks(): AuthorSiteLinks {
  return {
    showIcons: true,
    showTree: true,
    treeTitle: "Onde me encontrar",
    treeSubtitle: "Redes, contato e outros links",
    items: [
      linkItem("instagram", "instagram"),
      linkItem("youtube", "youtube"),
      linkItem("email", "email"),
      linkItem("whatsapp", "whatsapp"),
      linkItem("linktree", "linktree"),
    ],
  };
}

export function emptyAuthorSiteLink(kind: AuthorSiteLinkKind): AuthorSiteLink {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${kind}-${Date.now()}`;
  return linkItem(id, kind);
}

export function authorSiteLinkHref(kind: AuthorSiteLinkKind, rawValue: string) {
  const raw = rawValue.trim();
  if (!raw) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(raw)) return raw;
  if (kind === "email" || isEmail(raw)) return `mailto:${raw}`;
  if (kind === "phone") {
    const digits = raw.replace(/[^\d+]/g, "");
    return digits ? `tel:${digits}` : "";
  }
  if (kind === "whatsapp") {
    const digits = raw.replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : "";
  }
  if (/^www\./i.test(raw)) return `https://${raw}`;
  if (/^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(raw)) return `https://${raw}`;

  const host = PROFILE_HOST[kind];
  if (!host) {
    if (kind === "amazon" || kind === "website" || kind === "custom") return "";
    return "";
  }
  const handle = raw.replace(/^@/, "").replace(/^\//, "");
  if (!handle || /[\s<>]/.test(handle)) return "";
  return `${host}${encodeURIComponent(handle).replace(/%40/g, "@")}`;
}

export function authorSitePublicLinks(items: AuthorSiteLink[]) {
  return items.flatMap((item) => {
    if (!item.enabled) return [];
    const href = authorSiteLinkHref(item.kind, item.href);
    if (!href) return [];
    return [{ item, href }];
  });
}

export function hydrateAuthorSiteLinks(
  value: unknown,
  legacySocial: unknown,
  fallback: AuthorSiteLinks,
): AuthorSiteLinks {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const block = value as Partial<AuthorSiteLinks>;
    return {
      showIcons:
        typeof block.showIcons === "boolean" ? block.showIcons : fallback.showIcons,
      showTree:
        typeof block.showTree === "boolean" ? block.showTree : fallback.showTree,
      treeTitle:
        typeof block.treeTitle === "string" ? block.treeTitle : fallback.treeTitle,
      treeSubtitle:
        typeof block.treeSubtitle === "string"
          ? block.treeSubtitle
          : fallback.treeSubtitle,
      items: Array.isArray(block.items)
        ? block.items.flatMap((item, index) => {
            const link = hydrateLinkItem(item, index);
            return link ? [link] : [];
          })
        : fallback.items,
    };
  }

  const legacy = legacyLinkItems(legacySocial);
  if (legacy.length > 0) {
    return { ...fallback, items: legacy };
  }
  return fallback;
}

function linkItem(id: string, kind: AuthorSiteLinkKind): AuthorSiteLink {
  return {
    id,
    kind,
    label: AUTHOR_SITE_LINK_META[kind].label,
    href: "",
    enabled: true,
  };
}

function hydrateLinkItem(value: unknown, index: number): AuthorSiteLink | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<AuthorSiteLink>;
  const kind = isAuthorSiteLinkKind(String(item.kind ?? ""))
    ? (item.kind as AuthorSiteLinkKind)
    : kindFromLabel(typeof item.label === "string" ? item.label : "");
  const fallbackLabel = AUTHOR_SITE_LINK_META[kind].label;
  return {
    id: typeof item.id === "string" && item.id.trim() ? item.id : `${kind}-${index}`,
    kind,
    label:
      typeof item.label === "string" && item.label.trim()
        ? item.label
        : fallbackLabel,
    href: typeof item.href === "string" ? item.href : "",
    enabled: typeof item.enabled === "boolean" ? item.enabled : true,
  };
}

function legacyLinkItems(value: unknown): AuthorSiteLink[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (typeof item !== "string" || !item.trim()) return [];
    const kind = kindFromLabel(item);
    return [
      {
        id: `legacy-${index}`,
        kind,
        label: item.trim(),
        href: "",
        enabled: true,
      },
    ];
  });
}

function kindFromLabel(label: string): AuthorSiteLinkKind {
  const key = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
  if (key.includes("insta")) return "instagram";
  if (key.includes("face")) return "facebook";
  if (key === "x" || key.includes("twitter")) return "x";
  if (key.includes("you")) return "youtube";
  if (key.includes("tik")) return "tiktok";
  if (key.includes("linked")) return "linkedin";
  if (key.includes("thread")) return "threads";
  if (key.includes("whats")) return "whatsapp";
  if (key.includes("telegram")) return "telegram";
  if (key.includes("linktree") || key.includes("link tree")) return "linktree";
  if (key.includes("mail") || key.includes("e-mail") || key.includes("email")) {
    return "email";
  }
  if (key.includes("spot")) return "spotify";
  if (key.includes("goodread")) return "goodreads";
  if (key.includes("skoob")) return "skoob";
  if (key.includes("substack")) return "substack";
  if (key.includes("amazon")) return "amazon";
  if (key.includes("tel") || key.includes("fone") || key.includes("phone")) {
    return "phone";
  }
  if (key.includes("site") || key.includes("web")) return "website";
  return "custom";
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

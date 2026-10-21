import type { AuthorSitePressItem } from "@/lib/author-site/press";
import {
  defaultAuthorSiteLinks,
  type AuthorSiteLinks,
} from "@/lib/author-site/site-links";

export const AUTHOR_SITE_TEMPLATE_IDS = [
  "editorial-classico",
  "vanguarda",
  "profissional-moderno",
  "aura-romantica",
] as const;

export type AuthorSiteTemplateId = (typeof AUTHOR_SITE_TEMPLATE_IDS)[number];

export const AUTHOR_SITE_THEMES = {
  creme: {
    id: "creme",
    label: "Editorial Creme",
    dark: false,
    bgColor: "bg-[#f3efe2]",
    darkColor: "bg-[#1b1b19]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#2b2b2b]",
    background: "#f3efe2",
    accent: "#c3a372",
    accentColor: "text-[#c3a372]",
    accentBorder: "border-[#c3a372]",
    accentBg: "bg-[#c3a372]",
    boxBgColor: "bg-[#ece6d8]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#1b1b19]",
    buttonColor: "bg-[#1b1b19]",
    lightBgColor: "bg-[#f4f1e1]",
  },
  cinza: {
    id: "cinza",
    label: "Vanguarda Cinza",
    dark: false,
    bgColor: "bg-[#e8e8e8]",
    darkColor: "bg-[#3c3c3c]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-gray-900",
    background: "#e8e8e8",
    accent: "#c3a372",
    accentColor: "text-[#c3a372]",
    accentBorder: "border-[#c3a372]",
    accentBg: "bg-[#c3a372]",
    boxBgColor: "bg-[#d9d9d9]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#3c3c3c]",
    buttonColor: "bg-[#3c3c3c]",
    lightBgColor: "bg-[#f0f0f0]",
  },
  areia: {
    id: "areia",
    label: "Areia",
    dark: false,
    bgColor: "bg-[#f6f3ee]",
    darkColor: "bg-[#1b1b19]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-gray-900",
    background: "#f6f3ee",
    accent: "#c3a372",
    accentColor: "text-[#c3a372]",
    accentBorder: "border-[#c3a372]",
    accentBg: "bg-[#c3a372]",
    boxBgColor: "bg-[#ece6d8]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#c3a372]",
    buttonColor: "bg-[#c3a372]",
    lightBgColor: "bg-[#f6f3ee]",
  },
  oceano: {
    id: "oceano",
    label: "Oceano",
    dark: false,
    bgColor: "bg-[#e7eef2]",
    darkColor: "bg-[#24343c]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#1c2a31]",
    background: "#e7eef2",
    accent: "#3d5c68",
    accentColor: "text-[#3d5c68]",
    accentBorder: "border-[#3d5c68]",
    accentBg: "bg-[#3d5c68]",
    boxBgColor: "bg-[#d7e2e8]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#3d5c68]",
    buttonColor: "bg-[#3d5c68]",
    lightBgColor: "bg-[#eef3f6]",
  },
  gelo: {
    id: "gelo",
    label: "Gelo",
    dark: false,
    bgColor: "bg-[#f5f7f8]",
    darkColor: "bg-[#2f3438]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#1f2428]",
    background: "#f5f7f8",
    accent: "#6b7280",
    accentColor: "text-[#6b7280]",
    accentBorder: "border-[#6b7280]",
    accentBg: "bg-[#6b7280]",
    boxBgColor: "bg-[#eceff1]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#4b5563]",
    buttonColor: "bg-[#4b5563]",
    lightBgColor: "bg-[#f5f7f8]",
  },
  musgo: {
    id: "musgo",
    label: "Musgo",
    dark: false,
    bgColor: "bg-[#e8eee4]",
    darkColor: "bg-[#2f372c]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#243022]",
    background: "#e8eee4",
    accent: "#5c6b52",
    accentColor: "text-[#5c6b52]",
    accentBorder: "border-[#5c6b52]",
    accentBg: "bg-[#5c6b52]",
    boxBgColor: "bg-[#dce6d6]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#5c6b52]",
    buttonColor: "bg-[#5c6b52]",
    lightBgColor: "bg-[#eef3ea]",
  },
  vinho: {
    id: "vinho",
    label: "Vinho",
    dark: false,
    bgColor: "bg-[#f4ebe6]",
    darkColor: "bg-[#3a2428]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#2b1c1f]",
    background: "#f4ebe6",
    accent: "#7a3b48",
    accentColor: "text-[#7a3b48]",
    accentBorder: "border-[#7a3b48]",
    accentBg: "bg-[#7a3b48]",
    boxBgColor: "bg-[#eadfd8]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#7a3b48]",
    buttonColor: "bg-[#7a3b48]",
    lightBgColor: "bg-[#f7f0ec]",
  },
  rosa: {
    id: "rosa",
    label: "Rosa",
    dark: false,
    bgColor: "bg-[#f7eef1]",
    darkColor: "bg-[#3a2a30]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#2c1f24]",
    background: "#f7eef1",
    accent: "#9a5b6e",
    accentColor: "text-[#9a5b6e]",
    accentBorder: "border-[#9a5b6e]",
    accentBg: "bg-[#9a5b6e]",
    boxBgColor: "bg-[#eedfe5]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#9a5b6e]",
    buttonColor: "bg-[#9a5b6e]",
    lightBgColor: "bg-[#faf4f6]",
  },
  ardosia: {
    id: "ardosia",
    label: "Ardósia",
    dark: false,
    bgColor: "bg-white",
    darkColor: "bg-[#5d6e77]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-gray-800",
    background: "#ffffff",
    accent: "#5d6e77",
    accentColor: "text-[#5d6e77]",
    accentBorder: "border-[#5d6e77]",
    accentBg: "bg-[#5d6e77]",
    boxBgColor: "bg-[#f4f4f4]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#6d7e87]",
    buttonColor: "bg-[#5d6e77]",
    lightBgColor: "bg-[#f4f4f4]",
  },
  noir: {
    id: "noir",
    label: "Noir",
    dark: true,
    bgColor: "bg-[#18181b]",
    darkColor: "bg-[#0a0a0a]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#f3efe2]",
    background: "#18181b",
    accent: "#c3a372",
    accentColor: "text-[#c3a372]",
    accentBorder: "border-[#c3a372]",
    accentBg: "bg-[#c3a372]",
    boxBgColor: "bg-[#27272a]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#27272a]",
    buttonColor: "bg-[#3f3f46]",
    lightBgColor: "bg-[#18181b]",
  },
  carvao: {
    id: "carvao",
    label: "Carvão",
    dark: true,
    bgColor: "bg-[#141414]",
    darkColor: "bg-[#0c0c0c]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#f3efe2]",
    background: "#141414",
    accent: "#c3a372",
    accentColor: "text-[#c3a372]",
    accentBorder: "border-[#c3a372]",
    accentBg: "bg-[#c3a372]",
    boxBgColor: "bg-[#1f1f1f]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#1f1f1f]",
    buttonColor: "bg-[#2a2a2a]",
    lightBgColor: "bg-[#141414]",
  },
  marinho: {
    id: "marinho",
    label: "Marinho",
    dark: true,
    bgColor: "bg-[#121820]",
    darkColor: "bg-[#0b1016]",
    fontFamily: "font-serif",
    fontFamilyPrimary: "font-serif",
    fontFamilySecondary: "font-sans",
    pageText: "text-[#eef3f6]",
    background: "#121820",
    accent: "#eef3f6",
    accentColor: "text-[#eef3f6]",
    accentBorder: "border-[#eef3f6]",
    accentBg: "bg-[#3d5c68]",
    boxBgColor: "bg-[#1a232d]",
    fontPrimary: "font-serif",
    fontCursive: "italic",
    heroBgColor: "bg-[#1a232d]",
    buttonColor: "bg-[#2a3946]",
    lightBgColor: "bg-[#121820]",
  },
} as const;

export type AuthorSiteThemeId = keyof typeof AUTHOR_SITE_THEMES;
export type AuthorSiteTheme = (typeof AUTHOR_SITE_THEMES)[AuthorSiteThemeId];

export const AUTHOR_SITE_TEXT_COLORS = {
  tinta: { id: "tinta", label: "Tinta", hex: "#221f1c" },
  ocre: { id: "ocre", label: "Ocre", hex: "#9a7342" },
  grafite: { id: "grafite", label: "Grafite", hex: "#4a5c66" },
  vinho: { id: "vinho", label: "Vinho", hex: "#7a3b48" },
  oliva: { id: "oliva", label: "Oliva", hex: "#44543c" },
  marfim: { id: "marfim", label: "Marfim", hex: "#f3efe2" },
} as const;

export type AuthorSiteTextColorId = keyof typeof AUTHOR_SITE_TEXT_COLORS;

export type AuthorSiteBook = {
  cover: string;
  title: string;
  link: string;
};

export type AuthorSiteGridBook = {
  cover: string;
  alt: string;
  title: string;
  blurb: string;
  link: string;
};

export type AuthorSiteShopBook = {
  cover: string;
  title: string;
  price: string;
  link: string;
};

export type AuthorSiteStat = {
  value: string;
  label: string;
};

export const AUTHOR_SITE_SECTION_IDS = [
  "destaque",
  "historia",
  "livros",
  "sobre",
  "imprensa",
  "blog",
  "contato",
  "loja",
  "links",
] as const;

export type AuthorSiteSectionId = (typeof AUTHOR_SITE_SECTION_IDS)[number];

export type AuthorSiteSections = Record<AuthorSiteSectionId, boolean>;

export type AuthorPageData = {
  templateId: AuthorSiteTemplateId;
  theme: AuthorSiteTheme;
  textColorId: AuthorSiteTextColorId;
  sections: AuthorSiteSections;
  links: AuthorSiteLinks;
  navbar: {
    brand: string;
    links: string[];
  };
  header: {
    tagline: string;
    authorName: string;
    navLinks: string[];
  };
  hero: {
    name: string;
    roles: string;
    title: string;
    bio: string;
    greeting: string;
    text: string;
    buttonText: string;
    authorImage: string;
    socialLinks: string[];
    bookCover: string;
    bookTitle: string;
    accolade: string;
    status: string;
    buyLink: string;
  };
  media: {
    title: string;
    subtitle: string;
    videoThumbnail: string;
  };
  newsletter: {
    title: string;
    placeholder: string;
    buttonText: string;
  };
  footerWidgets: {
    merchText: string;
    instagramImages: string[];
    quote: string;
  };
  highlightBlock: {
    statNumber: string;
    statText: string;
    quote: string;
    signature: string;
    signatureImage: string;
  };
  featuredBook: {
    coverImage: string;
    title: string;
    author: string;
    subtitle: string;
    description: string;
    primaryButton: string;
    secondaryButton: string;
    link: string;
  };
  about: {
    image: string;
    authorImage: string;
    tagline: string;
    title: string;
    text: string;
    stats: AuthorSiteStat[];
    buttonText: string;
  };
  books: AuthorSiteBook[];
  booksGrid: AuthorSiteGridBook[];
  booksSection: {
    tagline: string;
    title: string;
    viewAllText: string;
    books: AuthorSiteShopBook[];
  };
  articleSection: {
    title: string;
    text: string;
    quote: string;
    sideImage: string;
  };
  press: {
    quote: string;
    author: string;
    vehicle: string;
    items: AuthorSitePressItem[];
  };
};

export const AUTHOR_SITE_TEMPLATES: {
  id: AuthorSiteTemplateId;
  name: string;
  kicker: string;
  description: string;
  thumbnail: string;
}[] = [
  {
    id: "editorial-classico",
    name: "Editorial Clássico",
    kicker: "Bestseller",
    description:
      "Fundo creme, faixa escura, capa em destaque, história em preto e branco e estante de livros.",
    thumbnail: "/author-site/editorial-classico.jpg",
  },
  {
    id: "vanguarda",
    name: "Vanguarda",
    kicker: "Contemporâneo",
    description:
      "Fundo cinza, retrato em preto e branco, obra em destaque e carrossel de capas.",
    thumbnail: "/author-site/vanguarda.jpg",
  },
  {
    id: "profissional-moderno",
    name: "Profissional Moderno",
    kicker: "Autor & marca",
    description:
      "Areia e dourado, retrato editorial, números em destaque e vitrine de livros.",
    thumbnail: "/author-site/profissional-moderno.jpg",
  },
  {
    id: "aura-romantica",
    name: "Aura Romântica",
    kicker: "Romance",
    description:
      "Branco e ardósia, nome em serif, saudação cursiva e grade de capas.",
    thumbnail: "/author-site/aura-romantica.jpg",
  },
];

const AURA_GRID_BOOKS = [
  {
    title: "O primeiro encontro",
    blurb:
      "Uma estudante de literatura aceita entrevistar um empresário cujo nome já pesa na cidade.",
  },
  {
    title: "O que não se diz",
    blurb:
      "O desejo chega antes da confiança. As regras, no entanto, já estão escritas.",
  },
  {
    title: "Até o fim",
    blurb:
      "Dois destinos se cruzam de um jeito que não dá para desfazer sem deixar marca.",
  },
  {
    title: "O outro lado",
    blurb:
      "O mundo dele é ordem, disciplina e um vazio que só ela parece ocupar.",
  },
  {
    title: "Depois de nós",
    blurb:
      "O caso terminou em ruptura. Ele ainda não consegue tirá-la da cabeça.",
  },
] as const;

const DEFAULT_COVERS = [
  "/books_tambs/4c071271d3acf4de96088a875fcecb5c.jpg",
  "/books_tambs/66e1c5963b1ceceff956efd01f2ba61f.jpg",
  "/books_tambs/e816accc36b239418fee9dd6db03d18a.jpg",
  "/books_tambs/4c5bc678a6e590733ca831591c14ec62.jpg",
  "/books_tambs/fed838d49b18c488791bfc4eedf7c728.jpg",
  "/books_tambs/ea7f7cb50390ec8d1e13710b98250c56.jpg",
] as const;

export function createDefaultAuthorPage(
  name: string,
  photoUrl: string | null,
  templateId: AuthorSiteTemplateId = "editorial-classico",
): AuthorPageData {
  const authorName = name.trim() || "Seu nome";
  const brand = authorName.split(" ")[0] || "Autor";
  const photo = photoUrl ?? "";
  const nameParts = authorName.split(" ");
  const stackedName =
    nameParts.length > 1
      ? `${nameParts.slice(0, -1).join(" ")}\n${nameParts.at(-1)}`
      : authorName;
  const isAura = templateId === "aura-romantica";
  const heroLetter = isAura
    ? `Olá e bem-vindo ao meu site.\n\nSou ${authorName}. Aqui você encontra os livros, as novidades e o que estou escrevendo agora. Sinta-se em casa.\n\nUm abraço,\n${authorName.split(" ")[0] || authorName}`
    : "Escreve sobre o que muda quando a história encontra o leitor. Clique para editar esta apresentação e deixar a sua voz na primeira dobra da página.";
  const navChips = defaultNavChips(templateId);
  const gridBooks = isAura
    ? AURA_GRID_BOOKS.map((book, index) => ({
        cover: DEFAULT_COVERS[index] ?? DEFAULT_COVERS[0],
        alt: book.title,
        title: book.title,
        blurb: book.blurb,
        link: "",
      }))
    : DEFAULT_COVERS.map((cover, index) => ({
        cover,
        alt: `Livro ${index + 1}`,
        title: `Livro ${index + 1}`,
        blurb:
          "Uma sinopse breve. Clique para editar e apresentar esta obra ao leitor.",
        link: "",
      }));

  return {
    templateId,
    theme: defaultThemeForTemplate(templateId),
    textColorId: defaultTextColorForTemplate(templateId),
    sections: defaultAuthorSiteSections(),
    links: defaultAuthorSiteLinks(),
    navbar: {
      brand: templateId === "profissional-moderno" ? brand : `${brand}.lab`,
      links: navChips,
    },
    header: {
      tagline: isAura ? "Romance contemporâneo" : "Site oficial do autor",
      authorName: authorName.toUpperCase(),
      navLinks: navChips,
    },
    hero: {
      name: stackedName,
      roles: "Autor, empreendedor, palestrante",
      title: `${authorName}:\nA arquitetura\nde outras\nrealidades.`,
      bio: heroLetter,
      greeting: isAura ? "Boas-vindas" : "Olá",
      text: heroLetter,
      buttonText: isAura ? "Ver livros" : "Saiba mais",
      authorImage: photo,
      socialLinks: ["Instagram", "Twitter", "YouTube"],
      bookCover: DEFAULT_COVERS[0],
      bookTitle: "Título da obra",
      accolade: "Lançamento em destaque",
      status: "Já nas livrarias",
      buyLink: "",
    },
    media: {
      title: "Em destaque",
      subtitle: "Uma cena da obra",
      videoThumbnail: DEFAULT_COVERS[2],
    },
    newsletter: {
      title: "Receba novidades por e-mail",
      placeholder: "Seu e-mail",
      buttonText: "Inscrever",
    },
    footerWidgets: {
      merchText: "Shop!",
      instagramImages: [photo || DEFAULT_COVERS[0], DEFAULT_COVERS[1], DEFAULT_COVERS[3]],
      quote: "Até logo, meu bem.",
    },
    highlightBlock: {
      statNumber: "18k",
      statText: "livros\npublicados",
      quote:
        "Às vezes você lê um livro e ele cola no peito. Você se convence de que o mundo partido só se junta de novo quando todos tiverem lido essas páginas.",
      signature: authorName,
      signatureImage: "",
    },
    featuredBook: {
      coverImage: DEFAULT_COVERS[0],
      title: "A obra em destaque",
      author: authorName,
      subtitle: "O romance de agora",
      description:
        "A história acontece quando o protagonista precisa escolher entre o que lembra e o que prefere inventar. Clique para editar este texto e apresentar o livro ao leitor.",
      primaryButton: "Começar a ler",
      secondaryButton: "Favoritos",
      link: "",
    },
    about: {
      image: photo,
      authorImage: photo,
      tagline: "Sobre mim",
      title: "O autor",
      text: "Escreva aqui uma biografia breve. Onde você escreve, o que busca no próximo livro, o que o leitor encontra nas suas páginas.",
      stats: [
        { value: "600", label: "Resenhas" },
        { value: "40k", label: "Leitores" },
        { value: "18", label: "Livros publicados" },
      ],
      buttonText: "Baixar o dossiê",
    },
    books: [
      { cover: DEFAULT_COVERS[0], title: "Livro I", link: "" },
      { cover: DEFAULT_COVERS[1], title: "Livro II", link: "" },
      { cover: DEFAULT_COVERS[2], title: "Livro III", link: "" },
    ],
    booksGrid: gridBooks,
    booksSection: {
      tagline: "Livros do autor",
      title: "O que ler agora?",
      viewAllText: "Ver todos",
      books: [
        { cover: DEFAULT_COVERS[0], title: "Livro I", price: "R$ 49,90", link: "" },
        { cover: DEFAULT_COVERS[1], title: "Livro II", price: "R$ 54,90", link: "" },
        { cover: DEFAULT_COVERS[2], title: "Livro III", price: "R$ 44,90", link: "" },
        { cover: DEFAULT_COVERS[3], title: "Livro IV", price: "R$ 59,90", link: "" },
      ],
    },
    articleSection: {
      title: "Por que nada nos livros é exatamente o que parece?",
      text: "Para entender esta obra, é preciso ler nas entrelinhas. Os poços são portais. A música não é cenário: é personagem. Os mundos paralelos ficam sempre perto. Clique para editar e deixar o seu manifesto.",
      quote:
        "“O mundo é um lugar onde você precisa provar a sua existência o tempo todo.”",
      sideImage: DEFAULT_COVERS[5],
    },
    press: {
      quote:
        "Um depoimento. Clique para editar e contar o que a imprensa — ou um leitor — disse sobre o seu trabalho.",
      author: "Nome do crítico",
      vehicle: "Veículo ou cidade",
      items: [],
    },
  };
}

export function isAuthorSiteThemeId(value: string): value is AuthorSiteThemeId {
  return value in AUTHOR_SITE_THEMES;
}

export function isAuthorSiteTextColorId(
  value: string,
): value is AuthorSiteTextColorId {
  return value in AUTHOR_SITE_TEXT_COLORS;
}

export function isAuthorSiteTemplateId(
  value: string,
): value is AuthorSiteTemplateId {
  return (AUTHOR_SITE_TEMPLATE_IDS as readonly string[]).includes(value);
}

export function emptyAuthorSiteBook(): AuthorSiteBook {
  return { cover: "", title: "Novo livro", link: "" };
}

export function emptyAuthorSiteGridBook(): AuthorSiteGridBook {
  return {
    cover: "",
    alt: "Livro",
    title: "Novo livro",
    blurb: "Sinopse breve. Clique para editar e apresentar esta obra ao leitor.",
    link: "",
  };
}

export function emptyAuthorSiteShopBook(): AuthorSiteShopBook {
  return { cover: "", title: "Novo livro", price: "R$ 0,00", link: "" };
}

export function emptyAuthorSiteStat(): AuthorSiteStat {
  return { value: "0", label: "Novo dado" };
}

export function defaultThemeForTemplate(templateId: AuthorSiteTemplateId) {
  if (templateId === "vanguarda") return AUTHOR_SITE_THEMES.cinza;
  if (templateId === "profissional-moderno") return AUTHOR_SITE_THEMES.areia;
  if (templateId === "aura-romantica") return AUTHOR_SITE_THEMES.ardosia;
  return AUTHOR_SITE_THEMES.creme;
}

export function defaultTextColorForTemplate(
  templateId: AuthorSiteTemplateId,
): AuthorSiteTextColorId {
  const theme = defaultThemeForTemplate(templateId);
  return theme.dark ? "marfim" : "tinta";
}

export function authorSiteInkHex(id: AuthorSiteTextColorId) {
  return AUTHOR_SITE_TEXT_COLORS[id].hex;
}

export function defaultAuthorSiteSections(): AuthorSiteSections {
  return {
    destaque: true,
    historia: true,
    livros: true,
    sobre: true,
    imprensa: true,
    blog: true,
    contato: true,
    loja: true,
    links: true,
  };
}

export function isAuthorSectionEnabled(
  sections: AuthorSiteSections,
  id: AuthorSiteSectionId,
) {
  return sections[id] !== false;
}

export function isAuthorNavLinkVisible(data: AuthorPageData, label: string) {
  const section = authorSiteChipHref(label).slice(1);
  if ((AUTHOR_SITE_SECTION_IDS as readonly string[]).includes(section)) {
    return isAuthorSectionEnabled(data.sections, section as AuthorSiteSectionId);
  }
  return true;
}

export function defaultNavChips(templateId: AuthorSiteTemplateId) {
  if (templateId === "editorial-classico") {
    return ["Destaque", "História", "Livros", "Imprensa"];
  }
  if (templateId === "aura-romantica") {
    return ["Início", "Sobre", "Livros", "Imprensa"];
  }
  if (templateId === "profissional-moderno") {
    return ["Início", "Livros", "Sobre", "Destaque", "Imprensa"];
  }
  return ["Início", "Livros", "Sobre", "Imprensa"];
}

export function replaceAuthorContatoChip(links: string[]) {
  const seen = new Set<string>();
  return links.flatMap((label) => {
    const next = authorSiteChipHref(label) === "#contato" ? "Destaque" : label;
    const key = next
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .trim();
    if (seen.has(key)) return [];
    seen.add(key);
    return [next];
  });
}

export function authorNavWithImprensa(links: string[]) {
  if (links.some((label) => authorSiteChipHref(label) === "#imprensa")) {
    return links;
  }
  return [...links, "Imprensa"];
}

export function isDarkAuthorTheme(theme: AuthorSiteTheme) {
  return theme.dark;
}

export function themeAccentText(theme: AuthorSiteTheme) {
  if (theme.dark) {
    return "text-[var(--as-accent)]";
  }
  return theme.accentColor;
}

export function authorSiteChipHref(label: string) {
  const key = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();

  if (key.includes("comentario") || key.includes("leitor")) return "#comentarios";
  if (key.includes("imprensa") || key.includes("press")) return "#imprensa";
  if (key.includes("histor")) return "#historia";
  if (key.includes("sobre")) return "#sobre";
  if (key.includes("linktree") || key === "links" || key.includes("redes")) {
    return "#links";
  }
  if (key.includes("loja") || key.includes("shop") || key.includes("merch")) {
    return "#loja";
  }
  if (key.includes("livro") || key.includes("book")) return "#livros";
  if (
    key.includes("destaque") ||
    key.includes("welcome") ||
    key.includes("boas")
  ) {
    return "#destaque";
  }
  if (
    key.includes("contato") ||
    key.includes("contact") ||
    key.includes("newsletter")
  ) {
    return "#contato";
  }
  if (key.includes("artigo") || key.includes("blog")) return "#blog";
  return "#topo";
}

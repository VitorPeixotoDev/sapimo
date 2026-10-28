import { COMMUNITY_CATEGORY_LABEL_MAX } from "@/lib/communities/limits";

export const COMMUNITY_CATEGORIES = [
  { id: "lit-ficcao-cientifica", label: "Ficção Científica", group: "Literatura" },
  { id: "lit-fantasia", label: "Fantasia & Realismo Mágico", group: "Literatura" },
  { id: "lit-terror-suspense", label: "Terror & Suspense", group: "Literatura" },
  { id: "lit-romance-drama", label: "Romance & Drama", group: "Literatura" },
  { id: "lit-poesia", label: "Poesia & Prosa Poética", group: "Literatura" },
  { id: "lit-policial-thriller", label: "Policial & Thriller", group: "Literatura" },
  { id: "lit-nao-ficcao", label: "Não-Ficção & Ensaios", group: "Literatura" },
  { id: "lit-processo-criativo", label: "Técnicas & Processo Criativo", group: "Literatura" },
  { id: "lit-leitura-critica-beta", label: "Leitura Crítica & Leitura Beta", group: "Literatura" },
  { id: "lit-mercado-editorial", label: "Publicação & Mercado Editorial", group: "Literatura" },
  { id: "lit-clube-de-leitura", label: "Clubes de Leitura & Resenhas", group: "Literatura" },
  { id: "lit-classicos", label: "Literatura Clássica", group: "Literatura" },
  { id: "cine-arte-cult", label: "Cinema de Arte & Cult", group: "Cinema & Audiovisual" },
  { id: "cine-nacional", label: "Cinema Nacional", group: "Cinema & Audiovisual" },
  { id: "cine-roteiro-analise", label: "Roteiro & Análise Cínematográfica", group: "Cinema & Audiovisual" },
  { id: "cine-series-tv", label: "Séries & Streaming", group: "Cinema & Audiovisual" },
  { id: "cine-animes-animacao", label: "Animes & Animação", group: "Cinema & Audiovisual" },
  { id: "cine-documentarios", label: "Documentários & Ensaios", group: "Cinema & Audiovisual" },
  { id: "mus-composicao-letra", label: "Composição & Letras", group: "Música" },
  { id: "mus-trilhas-sonoras", label: "Trilhas Sonoras & Instrumental", group: "Música" },
  { id: "mus-critica-resenhas", label: "Discos & Crítica Musical", group: "Música" },
  { id: "mus-podcasts-audio", label: "Podcasts & Narrativas em Áudio", group: "Música" },
  { id: "art-ilustracao-quadrinhos", label: "HQ, Mangás & Quadrinhos", group: "Artes Visuais" },
  { id: "art-fotografia", label: "Fotografia & Narrativa Visual", group: "Artes Visuais" },
  { id: "art-design-capas", label: "Design Gráfico & Capas", group: "Artes Visuais" },
  { id: "art-digital-tradicional", label: "Pintura, Escultura & Arte Digital", group: "Artes Visuais" },
  { id: "soc-filosofia-teoria", label: "Filosofia & Teoria Literária", group: "Humanidades" },
  { id: "soc-historia-memoria", label: "História & Memória", group: "Humanidades" },
  { id: "soc-ciencias-humanas", label: "Ciências Humanas & Sociedade", group: "Humanidades" },
  { id: "pop-rpg-boardgames", label: "RPG de Mesa & Worldbuilding", group: "Cultura Pop" },
  { id: "pop-narrativas-games", label: "Jogos & Narrativas Interativas", group: "Cultura Pop" },
  { id: "pop-geral-papo-furado", label: "Geral & Convivência", group: "Geral" },
] as const;

export type CommunityCategory = (typeof COMMUNITY_CATEGORIES)[number];

export const CUSTOM_CATEGORY_GROUP = "Outras";
export const CUSTOM_CATEGORY_SORT = 1000;

export function normalizeCategoryLabel(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, COMMUNITY_CATEGORY_LABEL_MAX);
}

export function categoryLabelError(value: string) {
  if (value.length < 2) return "A categoria precisa de ao menos 2 caracteres.";
  if (value.length > COMMUNITY_CATEGORY_LABEL_MAX) {
    return `A categoria pode ter no máximo ${COMMUNITY_CATEGORY_LABEL_MAX} caracteres.`;
  }
  if (!/[0-9a-zà-ÿ]/i.test(value)) return "Dê um nome à categoria.";
  return null;
}

export function categoryLabelKey(label: string) {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 80);
}

export function categoryIdFromLabel(label: string) {
  const slug = categoryLabelKey(label).replace(/ /g, "-").slice(0, 60);
  return slug ? `cat-${slug}` : "cat-nova";
}

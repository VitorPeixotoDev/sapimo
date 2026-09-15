export const ROLE_OPTIONS = [
  {
    value: "reader",
    kicker: "Perfil Leitor",
    title: "Quero apenas ler",
    description: "Descobrir novos autores, acompanhar lançamentos e comentar.",
  },
  {
    value: "author",
    kicker: "Perfil Autor",
    title: "Quero escrever",
    description: "Organizar projetos, desenvolver obras e buscar feedback.",
  },
] as const;

export const GENRE_OPTIONS = [
  {
    value: "literary_contemporary",
    emoji: "🎭",
    label: "Ficção Literária / Contemporânea",
    hint: "Linha Cia das Letras, Fósforo",
  },
  {
    value: "fantasy_scifi",
    emoji: "🐉",
    label: "Fantasia & Ficção Científica",
  },
  {
    value: "thriller",
    emoji: "🔍",
    label: "Suspense, Thriller & Policial",
  },
  {
    value: "romance",
    emoji: "💖",
    label: "Romance & Comédia Romântica",
  },
  {
    value: "historical",
    emoji: "📜",
    label: "Romance Histórico & Biografias",
  },
  {
    value: "essays",
    emoji: "🧠",
    label: "Ensaios, Filosofia & Humanidades",
    hint: "Linha Mutações/Ubu",
  },
  {
    value: "horror",
    emoji: "🔪",
    label: "Terror & Horror",
  },
  {
    value: "poetry",
    emoji: "📜",
    label: "Poesia & Crônicas",
  },
] as const;

export const PROSE_OPTIONS = [
  {
    value: "fast_paced",
    emoji: "☕",
    title: "Rápida e Envolvente",
    description: "Devoro capítulos curtos e tramas cheias de reviravoltas.",
  },
  {
    value: "dense_reflective",
    emoji: "🕯️",
    title: "Densa e Reflexiva",
    description:
      "Gosto de prosa trabalhada, foco nos personagens e profundidade ética/filosófica.",
  },
  {
    value: "experimental",
    emoji: "🚀",
    title: "Experiências Únicas",
    description:
      "Adoro narrativa experimental, mundos complexos e autores independentes.",
  },
] as const;

export const MIN_GENRES = 3;
export const MIN_AUTHORS = 1;
export const MAX_AUTHORS = 5;
export const STEP_COUNT = 4;

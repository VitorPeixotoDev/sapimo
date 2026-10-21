export const STORY_GENRES = [
  "fantasy",
  "romance",
  "sci_fi",
  "thriller",
  "contemporary",
] as const;

export const STORY_TONES = [
  "dark",
  "hot",
  "epic",
  "realistic",
  "humorous",
] as const;

export type StoryGenre = (typeof STORY_GENRES)[number];
export type StoryTone = (typeof STORY_TONES)[number];

export const MAX_BRIEFING_TONES = 3;

export const STORY_GENRE_LABELS: Record<StoryGenre, string> = {
  fantasy: "Fantasia",
  romance: "Romance",
  sci_fi: "Ficção científica",
  thriller: "Suspense",
  contemporary: "Contemporâneo",
};

export const STORY_TONE_LABELS: Record<StoryTone, string> = {
  dark: "Sombrio",
  hot: "Quente",
  epic: "Épico",
  realistic: "Realista",
  humorous: "Humorístico",
};

const GENRE_PROMPTS: Record<StoryGenre, string> = {
  fantasy:
    "O universo deve conter elementos mágicos, sistemas de regras próprias, criaturas mitológicas ou cenários além da realidade comum.",
  romance:
    "O foco central da narrativa deve ser o desenvolvimento emocional e o arco do relacionamento entre os protagonistas.",
  sci_fi:
    "Baseie a premissa em extrapolações tecnológicas, exploração espacial ou consequências científicas.",
  thriller:
    "Mantenha a tensão alta, com riscos iminentes, mistérios a serem resolvidos e um ritmo acelerado.",
  contemporary:
    "A história deve se passar no mundo atual, lidando com dilemas realistas e cotidianos.",
};

const TONE_PROMPTS: Record<StoryTone, string> = {
  dark: "Adote uma atmosfera sombria e opressiva. Os personagens devem ter moralidade cinzenta e os temas devem explorar o macabro, a violência ou o terror psicológico.",
  hot: "Inclua forte tensão sexual e descreva a intimidade e a atração física de forma visceral e explícita, respeitando as dinâmicas de poder consentidas.",
  epic: "A escala da história deve ser grandiosa, com riscos que afetam nações ou mundos inteiros. Use uma linguagem evocativa e dramática.",
  realistic:
    "Mantenha a linguagem crua e fundamentada. Evite clichês e foque nas falhas humanas, consequências lógicas e diálogos críveis.",
  humorous:
    "Integre sarcasmo, ironia ou situações cômicas. O texto deve ter leveza e quebrar a tensão com humor afiado.",
};

export function isStoryGenre(value: unknown): value is StoryGenre {
  return (
    typeof value === "string" &&
    (STORY_GENRES as readonly string[]).includes(value)
  );
}

export function isStoryTone(value: unknown): value is StoryTone {
  return (
    typeof value === "string" &&
    (STORY_TONES as readonly string[]).includes(value)
  );
}

export function sanitizeBriefingStyle(input: {
  genre: unknown;
  tones: unknown;
}): { genre: StoryGenre; tones: StoryTone[] } | null {
  if (!isStoryGenre(input.genre) || !Array.isArray(input.tones)) return null;
  const tones: StoryTone[] = [];
  for (const tone of input.tones) {
    if (!isStoryTone(tone) || tones.includes(tone)) continue;
    tones.push(tone);
    if (tones.length === MAX_BRIEFING_TONES) break;
  }
  if (tones.length === 0) return null;
  return { genre: input.genre, tones };
}

export function briefingStyleDirectives(
  genre: StoryGenre,
  tones: StoryTone[],
) {
  return [
    "DIRETRIZES DE GÊNERO:",
    GENRE_PROMPTS[genre],
    "",
    "DIRETRIZES DE TOM:",
    tones.map((tone) => TONE_PROMPTS[tone]).join(" "),
    "",
    "Não desvie da ideia central sustentada pelos cartões, pelas ligações e pelo contexto do autor.",
  ].join("\n");
}

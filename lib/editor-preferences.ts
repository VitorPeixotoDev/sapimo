export const WRITING_FONT_GROUPS = ["serif", "sans", "mono", "accessibility"] as const;

export type WritingFontGroup = (typeof WRITING_FONT_GROUPS)[number];

export const WRITING_FONTS = [
  {
    id: "lora",
    label: "Lora",
    group: "serif",
    cssVar: "--font-lora",
    fallback: "serif",
    description: "Alta legibilidade para blocos longos de prosa.",
  },
  {
    id: "merriweather",
    label: "Merriweather",
    group: "serif",
    cssVar: "--font-merriweather",
    fallback: "serif",
    description: "Serifada confortável para sessões longas.",
  },
  {
    id: "eb-garamond",
    label: "EB Garamond",
    group: "serif",
    cssVar: "--font-eb-garamond",
    fallback: "serif",
    description: "Toque clássico, estilo livro impresso.",
  },
  {
    id: "literata",
    label: "Literata",
    group: "serif",
    cssVar: "--font-literata",
    fallback: "serif",
    description: "Desenhada para leitura digital prolongada.",
  },
  {
    id: "inter",
    label: "Inter",
    group: "sans",
    cssVar: "--font-inter",
    fallback: "sans-serif",
    description: "Neutra e limpa para telas.",
  },
  {
    id: "plus-jakarta",
    label: "Plus Jakarta Sans",
    group: "sans",
    cssVar: "--font-plus-jakarta",
    fallback: "sans-serif",
    description: "Sans contemporânea, suave na escrita.",
  },
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    group: "mono",
    cssVar: "--font-jetbrains-mono",
    fallback: "monospace",
    description: "Visual de rascunho e máquina de escrever.",
  },
  {
    id: "fira-code",
    label: "Fira Code",
    group: "mono",
    cssVar: "--font-fira-code",
    fallback: "monospace",
    description: "Monoespaçada nítida para métricas e rascunho.",
  },
  {
    id: "atkinson",
    label: "Atkinson Hyperlegible",
    group: "accessibility",
    cssVar: "--font-atkinson",
    fallback: "sans-serif",
    description: "Máxima distinção entre caracteres.",
  },
] as const;

export type WritingFontId = (typeof WRITING_FONTS)[number]["id"];

export const FONT_GROUP_LABELS: Record<WritingFontGroup, string> = {
  serif: "Serifadas — prosa / imersão",
  sans: "Sans-serif — leitura limpa",
  mono: "Monoespaçadas — rascunho bruto",
  accessibility: "Acessibilidade",
};

export const WRITING_FONT_SIZES = [
  { id: "md", label: "Médio", className: "text-base leading-7", sample: "16" },
  { id: "lg", label: "Grande", className: "text-lg leading-8", sample: "18" },
  { id: "xl", label: "Enorme", className: "text-xl leading-9", sample: "20" },
] as const;

export type WritingFontSizeId = (typeof WRITING_FONT_SIZES)[number]["id"];

export const WRITING_THEMES = [
  {
    id: "pollen",
    label: "Papel pólen",
    className: "bg-[#FDFBF7] text-stone-800",
    swatch: "#FDFBF7",
  },
  {
    id: "paper",
    label: "Papel branco",
    className: "bg-white text-stone-800",
    swatch: "#ffffff",
  },
  {
    id: "cream",
    label: "Creme",
    className: "bg-[#f4ecd8] text-stone-800",
    swatch: "#f4ecd8",
  },
  {
    id: "night",
    label: "Noite",
    className: "bg-[#1c1917] text-stone-100",
    swatch: "#1c1917",
  },
] as const;

export type WritingThemeId = (typeof WRITING_THEMES)[number]["id"];

export const MAX_AUTHOR_VOCABULARY = 2_000;

export type EditorPreferences = {
  fontFamily: WritingFontId;
  fontSize: WritingFontSizeId;
  theme: WritingThemeId;
  dailyWordGoal: number | null;
  hideSapienteIntro: boolean;
  showFormattingMarks: boolean;
  vocabulary: string[];
};

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  fontFamily: "lora",
  fontSize: "lg",
  theme: "pollen",
  dailyWordGoal: null,
  hideSapienteIntro: false,
  showFormattingMarks: false,
  vocabulary: [],
};

export function isWritingFontId(value: string): value is WritingFontId {
  return WRITING_FONTS.some((font) => font.id === value);
}

export function isWritingFontSizeId(value: string): value is WritingFontSizeId {
  return WRITING_FONT_SIZES.some((size) => size.id === value);
}

export function isWritingThemeId(value: string): value is WritingThemeId {
  return WRITING_THEMES.some((theme) => theme.id === value);
}

export function getWritingFont(id: string) {
  return WRITING_FONTS.find((font) => font.id === id) ?? WRITING_FONTS[0];
}

export function getWritingFontSize(id: string) {
  return WRITING_FONT_SIZES.find((size) => size.id === id) ?? WRITING_FONT_SIZES[1];
}

export function getWritingTheme(id: string) {
  return WRITING_THEMES.find((theme) => theme.id === id) ?? WRITING_THEMES[0];
}

export function parseDailyWordGoal(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed =
    typeof value === "number" ? value : Number(String(value).replace(/\D+/g, ""));
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50_000) return null;
  return parsed;
}

export function normalizeVocabulary(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const words = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const token = item.trim().toLocaleLowerCase("pt-BR");
    if (token.length < 2 || token.length > 48) continue;
    if (!/^[\p{L}]+(?:['’][\p{L}]+)*(?:-[\p{L}]+)*$/u.test(token)) continue;
    words.add(token);
    if (words.size >= MAX_AUTHOR_VOCABULARY) break;
  }
  return [...words];
}

export function normalizeEditorPreferences(
  value: Partial<EditorPreferences> | null | undefined,
): EditorPreferences {
  return {
    fontFamily: value?.fontFamily && isWritingFontId(value.fontFamily)
      ? value.fontFamily
      : DEFAULT_EDITOR_PREFERENCES.fontFamily,
    fontSize: value?.fontSize && isWritingFontSizeId(value.fontSize)
      ? value.fontSize
      : DEFAULT_EDITOR_PREFERENCES.fontSize,
    theme: value?.theme && isWritingThemeId(value.theme)
      ? value.theme
      : DEFAULT_EDITOR_PREFERENCES.theme,
    dailyWordGoal: parseDailyWordGoal(value?.dailyWordGoal),
    hideSapienteIntro: value?.hideSapienteIntro === true,
    showFormattingMarks: value?.showFormattingMarks === true,
    vocabulary: normalizeVocabulary(value?.vocabulary),
  };
}

export function writingFontFamilyValue(id: string) {
  const font = getWritingFont(id);
  return `var(${font.cssVar}), ${font.fallback}`;
}

export const READING_THEMES = [
  {
    id: "original",
    label: "Original",
    background: "#ffffff",
    foreground: "#1c1c1e",
    muted: "#8e8e93",
    panel: "#f4f4f5",
    dark: false,
  },
  {
    id: "quiet",
    label: "Sereno",
    background: "#2c2c2e",
    foreground: "#e5e5ea",
    muted: "#8e8e93",
    panel: "#3a3a3c",
    dark: true,
  },
  {
    id: "paper",
    label: "Papel",
    background: "#f7f1e3",
    foreground: "#3b3429",
    muted: "#8a7e6e",
    panel: "#efe6d4",
    dark: false,
  },
  {
    id: "bold",
    label: "Intenso",
    background: "#000000",
    foreground: "#f5f5f7",
    muted: "#8e8e93",
    panel: "#1c1c1e",
    dark: true,
  },
  {
    id: "calm",
    label: "Calmo",
    background: "#f3e6d4",
    foreground: "#4a3728",
    muted: "#9c8168",
    panel: "#ead9c2",
    dark: false,
  },
  {
    id: "focus",
    label: "Foco",
    background: "#ecebe8",
    foreground: "#2b2b2b",
    muted: "#8a8a8a",
    panel: "#e0dfdb",
    dark: false,
  },
] as const;

export type ReadingThemeId = (typeof READING_THEMES)[number]["id"];

export const READING_FONT_STEPS = [
  { size: "1.05rem", leading: 1.68 },
  { size: "1.15rem", leading: 1.72 },
  { size: "1.28rem", leading: 1.76 },
  { size: "1.42rem", leading: 1.8 },
] as const;

export type ReadingPreferences = {
  theme: ReadingThemeId;
  fontStep: number;
  justify: boolean;
};

export const DEFAULT_READING_PREFERENCES: ReadingPreferences = {
  theme: "paper",
  fontStep: 1,
  justify: true,
};

const STORAGE_KEY = "sapimo:tasting-reader";

export function getReadingTheme(id: string) {
  return READING_THEMES.find((theme) => theme.id === id) ?? READING_THEMES[2];
}

export function clampFontStep(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_READING_PREFERENCES.fontStep;
  return Math.min(READING_FONT_STEPS.length - 1, Math.max(0, Math.round(value)));
}

export function isReadingThemeId(value: string): value is ReadingThemeId {
  return READING_THEMES.some((theme) => theme.id === value);
}

export function loadReadingPreferences(): ReadingPreferences {
  if (typeof window === "undefined") return DEFAULT_READING_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_READING_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>;
    return {
      theme:
        parsed.theme && isReadingThemeId(parsed.theme)
          ? parsed.theme
          : DEFAULT_READING_PREFERENCES.theme,
      fontStep: clampFontStep(
        parsed.fontStep ?? DEFAULT_READING_PREFERENCES.fontStep,
      ),
      justify: parsed.justify !== false,
    };
  } catch {
    return DEFAULT_READING_PREFERENCES;
  }
}

export function saveReadingPreferences(prefs: ReadingPreferences) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore quota / private mode */
  }
}

export function readingFontFamily() {
  return 'var(--font-eb-garamond), "Palatino Linotype", Palatino, serif';
}

export function estimatePageCount(wordCount: number) {
  return Math.max(1, Math.ceil(wordCount / 170));
}

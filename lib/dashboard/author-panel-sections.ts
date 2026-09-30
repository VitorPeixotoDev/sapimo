export const AUTHOR_PANEL_SECTIONS = [
  "presenca",
  "acoes",
  "textos",
  "leitores",
  "comentarios",
] as const;

export type AuthorPanelSectionId = (typeof AUTHOR_PANEL_SECTIONS)[number];

export type AuthorPanelSectionState = Record<AuthorPanelSectionId, boolean>;

export const DEFAULT_AUTHOR_PANEL_SECTIONS: AuthorPanelSectionState = {
  presenca: true,
  acoes: true,
  textos: true,
  leitores: true,
  comentarios: true,
};

export function normalizeAuthorPanelSections(
  value: unknown,
): AuthorPanelSectionState {
  const source = isRecord(value) ? value : {};
  return {
    presenca: source.presenca !== false,
    acoes: source.acoes !== false,
    textos: source.textos !== false,
    leitores: source.leitores !== false,
    comentarios: source.comentarios !== false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

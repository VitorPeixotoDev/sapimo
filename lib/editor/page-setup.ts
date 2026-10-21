export const PAGE_SIZES = [
  { id: "a4", label: "A4", widthMm: 210, heightMm: 297 },
  { id: "a5", label: "A5", widthMm: 148, heightMm: 210 },
  { id: "letter", label: "Letter", widthMm: 216, heightMm: 279 },
] as const;

export const PAGE_ORIENTATIONS = ["portrait", "landscape"] as const;
export const PAGE_FOOTER_MODES = ["number", "ofTotal", "none"] as const;
export const PAGE_MARGIN_PRESETS = [15, 20, 25.4, 30] as const;

export type PageSizeId = (typeof PAGE_SIZES)[number]["id"];
export type PageOrientation = (typeof PAGE_ORIENTATIONS)[number];
export type PageFooterMode = (typeof PAGE_FOOTER_MODES)[number];

export type PageSetup = {
  size: PageSizeId;
  orientation: PageOrientation;
  marginMm: number;
  header: string;
  footerMode: PageFooterMode;
  firstLineIndent: boolean;
  hyphenate: boolean;
};

export const DEFAULT_PAGE_SETUP: PageSetup = {
  size: "a4",
  orientation: "portrait",
  marginMm: 25.4,
  header: "",
  footerMode: "number",
  firstLineIndent: false,
  hyphenate: true,
};

function isPageSizeId(value: unknown): value is PageSizeId {
  return PAGE_SIZES.some((size) => size.id === value);
}

function isOrientation(value: unknown): value is PageOrientation {
  return value === "portrait" || value === "landscape";
}

function isFooterMode(value: unknown): value is PageFooterMode {
  return value === "number" || value === "ofTotal" || value === "none";
}

export function sanitizePageSetup(value: unknown): PageSetup {
  if (!value || typeof value !== "object") return { ...DEFAULT_PAGE_SETUP };
  const input = value as Record<string, unknown>;
  const margin =
    typeof input.marginMm === "number" && Number.isFinite(input.marginMm)
      ? Math.min(50, Math.max(10, input.marginMm))
      : DEFAULT_PAGE_SETUP.marginMm;

  return {
    size: isPageSizeId(input.size) ? input.size : DEFAULT_PAGE_SETUP.size,
    orientation: isOrientation(input.orientation)
      ? input.orientation
      : DEFAULT_PAGE_SETUP.orientation,
    marginMm: margin,
    header:
      typeof input.header === "string"
        ? input.header.replaceAll("\u0000", "").slice(0, 120)
        : "",
    footerMode: isFooterMode(input.footerMode)
      ? input.footerMode
      : DEFAULT_PAGE_SETUP.footerMode,
    firstLineIndent: input.firstLineIndent === true,
    hyphenate: input.hyphenate !== false,
  };
}

export function pageDimensions(setup: PageSetup) {
  const preset = PAGE_SIZES.find((size) => size.id === setup.size) ?? PAGE_SIZES[0];
  const landscape = setup.orientation === "landscape";
  const widthMm = landscape ? preset.heightMm : preset.widthMm;
  const heightMm = landscape ? preset.widthMm : preset.heightMm;
  return {
    width: `${widthMm}mm`,
    height: `${heightMm}mm`,
    margin: `${setup.marginMm}mm`,
    widthMm,
    heightMm,
  };
}

export function pageSetupCssVars(setup: PageSetup): Record<string, string> {
  const { width, height, margin } = pageDimensions(setup);
  return {
    "--word-page-width": width,
    "--word-page-height": height,
    "--word-page-margin": margin,
  };
}

export function formatPageFooter(
  pageNumber: number,
  pageCount: number,
  mode: PageFooterMode,
) {
  if (mode === "none") return "";
  if (mode === "ofTotal") return `${pageNumber} / ${pageCount}`;
  return String(pageNumber);
}

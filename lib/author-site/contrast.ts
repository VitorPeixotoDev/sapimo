import type { CSSProperties } from "react";
import type { AuthorSiteTheme } from "@/lib/author-site/page-data";

export const MOBILE_PAGE_FG = "![color:var(--as-page-fg)]";
export const MOBILE_ON_DARK = "![color:var(--as-on-dark)]";
export const MOBILE_ON_HERO = "![color:var(--as-on-hero)]";
export const MOBILE_MUTED =
  "![color:color-mix(in_oklab,var(--as-page-fg)_72%,transparent)]";
export const MOBILE_ON_DARK_MUTED =
  "![color:color-mix(in_oklab,var(--as-on-dark)_78%,transparent)]";
export const MOBILE_ACCENT = "![color:var(--as-accent)]";

const DARK_LUMINANCE = 0.45;

export function hexFromTailwindBg(className: string) {
  const arbitrary = className.match(/\[(#[0-9a-fA-F]{3,8})\]/);
  if (arbitrary) return normalizeHex(arbitrary[1]);
  if (className.includes("bg-white")) return "#ffffff";
  if (className.includes("bg-black")) return "#000000";
  return "#111111";
}

export function readableTextOn(background: string) {
  const bg = normalizeHex(background);
  const candidate = complementaryReadable(bg);
  if (contrastRatio(candidate, bg) >= 4.5) return candidate;
  return contrastRatio("#f6f1e8", bg) >= contrastRatio("#14110f", bg)
    ? "#f6f1e8"
    : "#14110f";
}

export function resolveAuthorSiteInk(
  theme: AuthorSiteTheme,
  inkHex = theme.dark ? "#f3efe2" : "#221f1c",
) {
  const pageBg = normalizeHex(theme.background);
  const darkBg = hexFromTailwindBg(theme.darkColor);
  const heroBg = hexFromTailwindBg(theme.heroBgColor);
  const ink = normalizeHex(inkHex);
  const pageFg = inkOnSurface(ink, pageBg);
  return {
    pageFg,
    onDark: inkOnSurface(ink, darkBg),
    onHero: inkOnSurface(ink, heroBg),
    accent: theme.dark ? pageFg : theme.accent,
  };
}

export function authorSiteContrastVars(
  theme: AuthorSiteTheme,
  inkHex = theme.dark ? "#f3efe2" : "#221f1c",
): CSSProperties {
  const { pageFg, onDark, onHero, accent } = resolveAuthorSiteInk(theme, inkHex);
  return {
    "--as-page-fg": pageFg,
    "--as-on-dark": onDark,
    "--as-on-hero": onHero,
    "--as-accent": accent,
    color: pageFg,
  } as CSSProperties;
}

function inkOnSurface(inkHex: string, surfaceHex: string) {
  if (contrastRatio(inkHex, surfaceHex) >= 4.5) return inkHex;
  const rgb = parseHex(inkHex) ?? [34, 31, 28];
  const { h, s } = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  const lum = relativeLuminance(surfaceHex);
  if (lum < DARK_LUMINANCE) {
    return hslToHex(h, clamp(s * 0.45 + 0.12, 0.12, 0.4), 0.93);
  }
  return hslToHex(h, clamp(s + 0.08, 0.12, 0.58), 0.14);
}

function complementaryReadable(background: string) {
  const rgb = parseHex(background) ?? [0, 0, 0];
  const { h, s } = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  const oppositeHue = (h + 180) % 360;
  const lum = relativeLuminance(background);
  if (lum < DARK_LUMINANCE) {
    const sat = s < 0.08 ? 0.16 : clamp(s * 0.42 + 0.12, 0.14, 0.4);
    return hslToHex(oppositeHue, sat, 0.93);
  }
  const sat = s < 0.08 ? 0.1 : clamp(s + 0.08, 0.12, 0.58);
  return hslToHex(oppositeHue, sat, 0.14);
}

function contrastRatio(a: string, b: string) {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  const hi = Math.max(first, second);
  const lo = Math.min(first, second);
  return (hi + 0.05) / (lo + 0.05);
}

function relativeLuminance(hex: string) {
  const rgb = parseHex(hex) ?? [0, 0, 0];
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function parseHex(hex: string): [number, number, number] | null {
  const normalized = normalizeHex(hex).slice(1);
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return null;
  const value = Number.parseInt(normalized, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function normalizeHex(hex: string) {
  const raw = hex.trim();
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toLowerCase();
  }
  return raw.toLowerCase();
}

function rgbToHsl(r: number, g: number, b: number) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: lightness };
  const delta = max - min;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue = 0;
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  return { h: hue * 60, s: saturation, l: lightness };
}

function hslToHex(h: number, s: number, l: number) {
  const hue = (((h % 360) + 360) % 360) / 360;
  if (s === 0) return toHex(l, l, l);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return toHex(
    hueToRgb(p, q, hue + 1 / 3),
    hueToRgb(p, q, hue),
    hueToRgb(p, q, hue - 1 / 3),
  );
}

function hueToRgb(p: number, q: number, t: number) {
  let tone = t;
  if (tone < 0) tone += 1;
  if (tone > 1) tone -= 1;
  if (tone < 1 / 6) return p + (q - p) * 6 * tone;
  if (tone < 1 / 2) return q;
  if (tone < 2 / 3) return p + (q - p) * (2 / 3 - tone) * 6;
  return p;
}

function toHex(r: number, g: number, b: number) {
  const channel = (value: number) =>
    Math.round(clamp(value, 0, 1) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

import type { PrimaryRole } from "@/src/db/schema";

export const DASHBOARD_SECTIONS = ["biblioteca", "originais"] as const;

export type DashboardSection = (typeof DASHBOARD_SECTIONS)[number];

export const BIBLIOTECA_HREF = "/dashboard";
export const ORIGINAIS_HREF = "/dashboard/originais";
export const SITE_HREF = "/dashboard/site";
export const LOJA_HREF = "/dashboard/loja";
export const CLUBE_HREF = "/dashboard/clube";
export const PAINEL_HREF = "/dashboard/painel";
export const COMUNIDADE_HREF = "/dashboard/comunidade";
export const CLUBES_HREF = "/dashboard/clubes";
export const COMUNIDADES_HREF = "/dashboard/comunidades";
export const RESENHAS_HREF = "/dashboard/resenhas";
export const CARRINHO_HREF = "/dashboard/carrinho";

export const PRESENCE_NAV = [
  {
    id: "loja",
    href: LOJA_HREF,
    label: "Loja do Autor",
    hint: "Livros à venda",
  },
  {
    id: "clube",
    href: CLUBE_HREF,
    label: "Clube do Autor",
    hint: "O seu clube",
  },
  {
    id: "painel",
    href: PAINEL_HREF,
    label: "Painel do Autor",
    hint: "O seu espaço",
  },
  {
    id: "comunidade",
    href: COMUNIDADE_HREF,
    label: "Comunidade",
    hint: "Suas comunidades",
  },
] as const;

export type PresencePageId = (typeof PRESENCE_NAV)[number]["id"];

export const READER_DIRECTORIES = [
  {
    id: "clubes",
    href: CLUBES_HREF,
    label: "Clubes de autores",
    hint: "Os clubes",
  },
  {
    id: "comunidades",
    href: COMUNIDADES_HREF,
    label: "Comunidades",
    hint: "Fóruns de idéias",
  },
  {
    id: "resenhas",
    href: RESENHAS_HREF,
    label: "Clube de Resenhas",
    hint: "Resenhas de leitores",
  },
] as const;

export type ReaderDirectoryId = (typeof READER_DIRECTORIES)[number]["id"];

export type DashboardChrome =
  | DashboardSection
  | PresencePageId
  | ReaderDirectoryId
  | "carrinho";

export function matchesDashboardPath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function defaultDashboardSection(role: PrimaryRole): DashboardSection {
  return prefersAuthorLayout(role) ? "originais" : "biblioteca";
}

export function parseDashboardSection(value: unknown): DashboardSection | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "originais" || raw === "biblioteca") return raw;
  return null;
}

export function dashboardSectionHref(section: DashboardSection) {
  return section === "originais" ? ORIGINAIS_HREF : BIBLIOTECA_HREF;
}

export function dashboardHomeHref(role: PrimaryRole) {
  return dashboardSectionHref(defaultDashboardSection(role));
}

export function prefersAuthorLayout(role: PrimaryRole) {
  return role === "author";
}

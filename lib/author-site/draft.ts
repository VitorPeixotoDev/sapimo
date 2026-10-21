import {
  createDefaultAuthorPage,
  type AuthorPageData,
  type AuthorSiteTemplateId,
} from "@/lib/author-site/page-data";
import { hydrateAuthorPageData } from "@/lib/author-site/hydrate";

const STORAGE_PREFIX = "sapimo:author-site:v5:";

export function authorSiteDraftKey(userId: string) {
  return `${STORAGE_PREFIX}${userId}`;
}

export function readStoredAuthorSiteDraft(userId: string): AuthorPageData | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(authorSiteDraftKey(userId));
    if (!raw) return null;
    return hydrateAuthorPageData(
      JSON.parse(raw),
      createDefaultAuthorPage("Autor", null),
    );
  } catch {
    return null;
  }
}

export function loadAuthorSiteDraft(
  userId: string,
  name: string,
  photoUrl: string | null,
): AuthorPageData {
  const fallback = createDefaultAuthorPage(name, photoUrl);
  const stored = readStoredAuthorSiteDraft(userId);
  if (!stored) return fallback;
  return hydrateAuthorPageData(stored, fallback);
}

export function saveAuthorSiteDraft(userId: string, data: AuthorPageData) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(authorSiteDraftKey(userId), JSON.stringify(data));
  } catch {
    // quota / private mode
  }
}

export function selectAuthorSiteTemplate(
  current: AuthorPageData,
  templateId: AuthorSiteTemplateId,
  name: string,
  photoUrl: string | null,
): AuthorPageData {
  if (current.templateId === templateId) {
    return { ...current, templateId };
  }
  const next = createDefaultAuthorPage(name, photoUrl, templateId);
  return {
    ...next,
    links: current.links ?? next.links,
    sections: current.sections ?? next.sections,
    press: current.press ?? next.press,
  };
}

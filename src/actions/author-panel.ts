"use server";

import { revalidatePath } from "next/cache";
import { authorSiteHref } from "@/lib/author-site/paths";
import {
  setOwnedCommentFeatured,
  updateOwnedAuthorPanelSections,
} from "@/lib/dashboard/author-panel";
import type { AuthorPanelSectionState } from "@/lib/dashboard/author-panel-sections";
import { PAINEL_HREF, SITE_HREF } from "@/lib/dashboard/section";

export async function updateAuthorPanelSections(sections: AuthorPanelSectionState) {
  return updateOwnedAuthorPanelSections(sections);
}

export async function featureAuthorComment(commentId: string, featured: boolean) {
  const result = await setOwnedCommentFeatured(commentId, featured);
  if (result.ok) {
    revalidatePath(PAINEL_HREF);
    revalidatePath(SITE_HREF);
    if (result.slug) revalidatePath(authorSiteHref(result.slug));
  }
  return result;
}

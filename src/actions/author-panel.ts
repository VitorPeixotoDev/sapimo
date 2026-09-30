"use server";

import { updateOwnedAuthorPanelSections } from "@/lib/dashboard/author-panel";
import type { AuthorPanelSectionState } from "@/lib/dashboard/author-panel-sections";

export async function updateAuthorPanelSections(sections: AuthorPanelSectionState) {
  return updateOwnedAuthorPanelSections(sections);
}

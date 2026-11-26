"use server";

import type { JSONContent } from "@tiptap/react";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { authorSiteHref } from "@/lib/author-site/paths";
import { authorProfileHref } from "@/lib/authors/paths";
import { PAINEL_HREF } from "@/lib/dashboard/section";
import type { TastingPublishInput } from "@/lib/tasting/audience";
import type { TastingCirculationStatus } from "@/lib/tasting/circulation";
import { listOwnedAcceptedBetaReaders } from "@/lib/beta-reader/dal";
import {
  addTastingComment,
  deleteOwnedTastingComment,
  getPublicTastingChapter,
  recordTastingShare,
  recordTastingView,
  publishOwnedTastingPassage,
  publishOwnedTastingSelection,
  setOwnedChapterTasting,
  setOwnedTastingCirculation,
  setOwnedSectionTasting,
  updateOwnedTastingComment,
  upsertTastingRating,
  withdrawOwnedManuscriptTasting,
} from "@/lib/tasting/dal";

export async function setTastingCirculation(
  chapterId: string,
  status: TastingCirculationStatus,
) {
  const result = await setOwnedTastingCirculation(chapterId, status);
  if (result.ok) {
    revalidatePath("/dashboard");
    revalidatePath(PAINEL_HREF);
    revalidatePath(authorProfileHref(result.authorId));
  }
  return result;
}

export async function listTastingBetaReaders() {
  return listOwnedAcceptedBetaReaders();
}

export async function setChapterTasting(
  chapterId: string,
  available: boolean,
  input?: TastingPublishInput,
) {
  const result = await setOwnedChapterTasting(chapterId, available, input);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function publishTastingSelection(
  manuscriptId: string,
  chapterIds: string[],
  input: TastingPublishInput,
) {
  const result = await publishOwnedTastingSelection(manuscriptId, chapterIds, input);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function withdrawTasting(
  manuscriptId: string,
  scope: "all" | "bundle" = "all",
) {
  const result = await withdrawOwnedManuscriptTasting(manuscriptId, scope);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function publishTastingPassage(
  manuscriptId: string,
  content: JSONContent,
  input: TastingPublishInput,
  chapterTitle: string,
) {
  const result = await publishOwnedTastingPassage(
    manuscriptId,
    content,
    input,
    chapterTitle,
  );
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function setSectionTasting(
  manuscriptId: string,
  folderId: string,
  available: boolean,
  input?: TastingPublishInput,
) {
  const result = await setOwnedSectionTasting(manuscriptId, folderId, available, input);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function getTastingChapter(chapterId: string) {
  const chapter = await getPublicTastingChapter(chapterId);
  after(() => recordTastingView(chapterId).catch(() => undefined));
  return { chapter };
}

export async function postTastingComment(
  chapterId: string,
  body: string,
  quote?: {
    quote: string;
    paragraphIndex: number;
    startOffset: number;
    endOffset: number;
  },
) {
  const result = await addTastingComment(chapterId, body, quote);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function editTastingComment(commentId: string, body: string) {
  const result = await updateOwnedTastingComment(commentId, body);
  if (result.ok) revalidateTastingComment(result);
  return result;
}

export async function deleteTastingComment(commentId: string) {
  const result = await deleteOwnedTastingComment(commentId);
  if (result.ok) revalidateTastingComment(result);
  return result;
}

function revalidateTastingComment(result: {
  authorId: string;
  featured: boolean;
  siteSlug: string | null;
}) {
  revalidatePath("/dashboard");
  revalidatePath(PAINEL_HREF);
  revalidatePath(authorProfileHref(result.authorId));
  if (result.featured && result.siteSlug) {
    revalidatePath(authorSiteHref(result.siteSlug));
  }
}

export async function saveTastingRating(chapterId: string, score: number) {
  const result = await upsertTastingRating(chapterId, score);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function shareTastingChapter(chapterId: string) {
  const result = await recordTastingShare(chapterId);
  if (result.ok) {
    revalidatePath("/dashboard");
    revalidatePath(authorProfileHref(result.authorId));
  }
  return result;
}

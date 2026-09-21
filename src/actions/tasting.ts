"use server";

import { revalidatePath } from "next/cache";
import { authorProfileHref } from "@/lib/authors/paths";
import {
  addTastingComment,
  getPublicTastingChapter,
  recordTastingShare,
  recordTastingView,
  setOwnedChapterTasting,
  setOwnedSectionTasting,
  upsertTastingRating,
} from "@/lib/tasting/dal";

export async function setChapterTasting(chapterId: string, available: boolean) {
  const result = await setOwnedChapterTasting(chapterId, available);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function setSectionTasting(
  manuscriptId: string,
  folderId: string,
  available: boolean,
) {
  const result = await setOwnedSectionTasting(manuscriptId, folderId, available);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function getTastingChapter(chapterId: string) {
  const [chapter] = await Promise.all([
    getPublicTastingChapter(chapterId),
    recordTastingView(chapterId).catch(() => undefined),
  ]);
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

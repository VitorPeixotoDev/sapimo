"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { authorProfileHref } from "@/lib/authors/paths";
import { PAINEL_HREF } from "@/lib/dashboard/section";
import type { TastingCirculationStatus } from "@/lib/tasting/circulation";
import {
  addTastingComment,
  getPublicTastingChapter,
  recordTastingShare,
  recordTastingView,
  publishOwnedTastingSelection,
  setOwnedChapterTasting,
  setOwnedTastingCirculation,
  setOwnedSectionTasting,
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

export async function setChapterTasting(chapterId: string, available: boolean) {
  const result = await setOwnedChapterTasting(chapterId, available);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function publishTastingSelection(
  manuscriptId: string,
  chapterIds: string[],
) {
  const result = await publishOwnedTastingSelection(manuscriptId, chapterIds);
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

"use server";

import { revalidatePath } from "next/cache";
import {
  addTastingComment,
  getPublicTastingChapter,
  recordTastingView,
  setOwnedChapterTasting,
  upsertTastingRating,
} from "@/lib/tasting/dal";

export async function setChapterTasting(chapterId: string, available: boolean) {
  const result = await setOwnedChapterTasting(chapterId, available);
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

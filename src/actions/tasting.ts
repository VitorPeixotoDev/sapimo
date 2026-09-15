"use server";

import { revalidatePath } from "next/cache";
import {
  getPublicTastingChapter,
  setOwnedChapterTasting,
} from "@/lib/tasting/dal";

export async function setChapterTasting(chapterId: string, available: boolean) {
  const result = await setOwnedChapterTasting(chapterId, available);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}

export async function getTastingChapter(chapterId: string) {
  const chapter = await getPublicTastingChapter(chapterId);
  return { chapter };
}

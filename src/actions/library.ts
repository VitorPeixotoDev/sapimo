"use server";

import { revalidatePath } from "next/cache";
import { authorProfileHref } from "@/lib/authors/paths";
import { toggleOwnedLibrarySave } from "@/lib/library/dal";

export async function toggleLibrarySave(chapterId: string) {
  const result = await toggleOwnedLibrarySave(chapterId);
  if (result.ok) {
    revalidatePath("/dashboard");
    revalidatePath(authorProfileHref(result.authorId));
  }
  return result;
}

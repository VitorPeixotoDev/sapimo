"use server";

import { revalidatePath } from "next/cache";
import { createOwnedCommunity } from "@/lib/community/dal";
import { COMUNIDADE_HREF } from "@/lib/dashboard/section";

export async function createAuthorCommunity(name: string) {
  const result = await createOwnedCommunity(name);
  if (result.ok) {
    revalidatePath(COMUNIDADE_HREF);
    revalidatePath(result.href);
  }
  return result;
}

"use server";

import { revalidatePath } from "next/cache";
import { setOwnedBetaFeedbackIgnored } from "@/lib/tasting/devolutivas";

export async function ignoreBetaFeedback(commentId: string) {
  return updateBetaFeedback(commentId, true);
}

export async function restoreBetaFeedback(commentId: string) {
  return updateBetaFeedback(commentId, false);
}

async function updateBetaFeedback(commentId: string, ignored: boolean) {
  const result = await setOwnedBetaFeedbackIgnored(commentId, ignored);
  if (result.ok) {
    revalidatePath("/editor", "layout");
    revalidatePath("/dashboard/originais");
    revalidatePath("/dashboard/painel");
  }
  return result;
}

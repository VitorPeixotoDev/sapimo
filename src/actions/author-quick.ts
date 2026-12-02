"use server";

import { auth } from "@/auth";
import { getAuthorQuickCard } from "@/lib/authors/quick-card";

export async function loadAuthorQuickCard(authorId: string) {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "Entre para ver o autor." };

  const card = await getAuthorQuickCard(authorId);
  if (!card) return { ok: false as const, error: "Não encontramos esse autor." };
  return { ok: true as const, card };
}

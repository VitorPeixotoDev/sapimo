"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { dashboardHomeHref, ORIGINAIS_HREF } from "@/lib/dashboard/section";
import { db } from "@/src/db";
import {
  isPrimaryRole,
  isProseStyle,
  parsePreferenceList,
} from "@/lib/onboarding/parse";
import { MAX_AUTHORS, MIN_AUTHORS } from "@/lib/onboarding/options";
import { userPreferences, users } from "@/src/db/schema";

export type OnboardingState = {
  error?: string;
};

export async function completeOnboarding(
  _prevState: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    return { error: "Sessão inválida. Entre novamente." };
  }

  const primaryRole = String(formData.get("primaryRole") ?? "");
  const proseStyle = String(formData.get("proseStyle") ?? "");

  if (!isPrimaryRole(primaryRole) || !isProseStyle(proseStyle)) {
    return { error: "Escolha seu papel e o estilo de prosa preferido." };
  }

  const favoriteGenres = parsePreferenceList(formData, "favoriteGenres", 8);
  const favoriteAuthors = parsePreferenceList(
    formData,
    "favoriteAuthors",
    MAX_AUTHORS,
  );

  if (favoriteGenres.length < 3) {
    return { error: "Selecione pelo menos 3 gêneros." };
  }

  if (
    favoriteAuthors.length < MIN_AUTHORS ||
    favoriteAuthors.length > MAX_AUTHORS
  ) {
    return { error: "Selecione entre 1 e 5 autores de cabeceira." };
  }

  await db
    .insert(userPreferences)
    .values({
      userId: user.id,
      primaryRole,
      proseStyle,
      favoriteGenres,
      favoriteAuthors,
      onboardingCompleted: true,
    })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: {
        primaryRole,
        proseStyle,
        favoriteGenres,
        favoriteAuthors,
        onboardingCompleted: true,
      },
    });

  revalidatePath("/dashboard");
  revalidatePath(ORIGINAIS_HREF);
  revalidatePath("/");
  revalidatePath("/onboarding");
  redirect(dashboardHomeHref(primaryRole));
}

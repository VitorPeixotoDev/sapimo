"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import { deleteUserAvatar, saveUserAvatar } from "@/lib/avatar/dal";
import { MAX_AUTHORS, MIN_AUTHORS, MIN_GENRES } from "@/lib/onboarding/options";
import {
  isPrimaryRole,
  isProseStyle,
  parsePreferenceList,
} from "@/lib/onboarding/parse";
import {
  canonicalizeUsername,
  isUniqueViolation,
  usernameError,
} from "@/lib/profile/username";
import { db } from "@/src/db";
import { userPreferences, users } from "@/src/db/schema";

export type ProfileState = {
  error?: string;
  ok?: boolean;
};

export async function updateProfile(
  _prevState: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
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

  const name = String(formData.get("name") ?? "")
    .trim()
    .slice(0, 80);

  if (!name) {
    return { error: "Informe como você quer ser chamado." };
  }

  const username = canonicalizeUsername(String(formData.get("username") ?? ""));
  const invalidUsername = usernameError(username);
  if (invalidUsername) return { error: invalidUsername };

  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.username, username), ne(users.id, user.id)))
    .limit(1);

  if (taken) return { error: "Esse nome de usuário já está em uso." };

  const primaryRole = String(formData.get("primaryRole") ?? "");
  const proseStyle = String(formData.get("proseStyle") ?? "");

  if (!isPrimaryRole(primaryRole) || !isProseStyle(proseStyle)) {
    return { error: "Escolha seu papel e o estilo de prosa preferido." };
  }

  const favoriteGenres = parsePreferenceList(
    formData,
    "favoriteGenres",
    8,
  );
  const favoriteAuthors = parsePreferenceList(
    formData,
    "favoriteAuthors",
    MAX_AUTHORS,
  );

  if (favoriteGenres.length < MIN_GENRES) {
    return { error: "Selecione pelo menos 3 gêneros." };
  }

  if (
    favoriteAuthors.length < MIN_AUTHORS ||
    favoriteAuthors.length > MAX_AUTHORS
  ) {
    return { error: "Selecione entre 1 e 5 autores de cabeceira." };
  }

  try {
    await db.update(users).set({ name, username }).where(eq(users.id, user.id));
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Esse nome de usuário já está em uso." };
    }
    throw error;
  }

  const avatar = formData.get("avatar");
  if (avatar instanceof File && avatar.size > 0) {
    const saved = await saveUserAvatar(
      user.id,
      new Uint8Array(await avatar.arrayBuffer()),
    );
    if ("error" in saved) return saved;
  } else if (String(formData.get("removeAvatar") ?? "") === "1") {
    await deleteUserAvatar(user.id);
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
  revalidatePath(`/dashboard/autor/${user.id}`);
  revalidatePath(ORIGINAIS_HREF);
  revalidatePath("/");
  revalidatePath("/editor", "layout");
  revalidatePath(`/api/avatar/${user.id}`);

  return { ok: true };
}

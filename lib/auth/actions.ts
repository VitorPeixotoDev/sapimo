"use server";

import { signIn, signOut } from "@/auth";

function safeRedirectTo(value: FormDataEntryValue | null) {
  const path = typeof value === "string" ? value : "/";
  if (path.startsWith("/") && !path.startsWith("//")) return path;
  return "/";
}

export async function signInWithGoogle(formData: FormData) {
  await signIn("google", { redirectTo: safeRedirectTo(formData.get("callbackUrl")) });
}

export async function signOutToLogin() {
  await signOut({ redirectTo: "/login" });
}

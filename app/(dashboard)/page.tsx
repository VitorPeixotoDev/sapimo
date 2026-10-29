import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LandingPage } from "@/components/landing/landing-page";
import { dashboardHomeHref } from "@/lib/dashboard/section";
import { getLiteraryPreferences } from "@/lib/onboarding";

export const metadata: Metadata = {
  title: "Sapimo — tudo o que o autor e o leitor sempre quiseram",
  description:
    "Do mapa mental da sua história até o clube de leitores e a loja própria. Planeje, escreva, publique e monetize literatura independente.",
};

export default async function HomePage() {
  const session = await auth();

  if (session?.user?.id) {
    const preferences = await getLiteraryPreferences(session.user.id);

    if (!preferences) {
      redirect("/onboarding");
    }

    redirect(dashboardHomeHref(preferences.primaryRole));
  }

  return <LandingPage />;
}

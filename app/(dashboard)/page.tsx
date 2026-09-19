import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { dashboardHomeHref } from "@/lib/dashboard/section";
import { getLiteraryPreferences } from "@/lib/onboarding";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const preferences = await getLiteraryPreferences(session.user.id);

  if (!preferences) {
    redirect("/onboarding");
  }

  redirect(dashboardHomeHref(preferences.primaryRole));
}

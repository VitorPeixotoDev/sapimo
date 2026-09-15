import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { hasCompletedOnboarding } from "@/lib/onboarding";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (!(await hasCompletedOnboarding(session.user.id))) {
    redirect("/onboarding");
  }

  redirect("/dashboard");
}

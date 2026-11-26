import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { PaperScene } from "@/components/shell/paper-scene";
import { dashboardHomeHref } from "@/lib/dashboard/section";
import { getLiteraryPreferences } from "@/lib/onboarding";

export const metadata = {
  title: "Onboarding · Sapimo",
};

export default async function OnboardingPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const preferences = await getLiteraryPreferences(session.user.id);

  if (preferences) {
    redirect(dashboardHomeHref(preferences.primaryRole));
  }

  const firstName = session.user.name?.split(" ")[0];

  return (
    <PaperScene className="max-w-3xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex min-h-full w-full flex-col rounded-3xl border border-white/50 bg-white/40 p-6 shadow-xl shadow-black/5 backdrop-blur-lg sm:p-8">
        <OnboardingForm firstName={firstName} />
      </div>
    </PaperScene>
  );
}

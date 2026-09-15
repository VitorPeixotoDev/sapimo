import Link from "next/link";
import { BookOpen, LogOut, PenLine } from "lucide-react";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import { signOutToLogin } from "@/lib/auth/actions";
import type { AuthUser } from "@/lib/auth/types";
import type { DashboardSection } from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    id: "biblioteca" as const,
    href: "/dashboard",
    label: "Biblioteca",
    hint: "Sua estante",
    icon: BookOpen,
  },
  {
    id: "originais" as const,
    href: "/dashboard?secao=originais",
    label: "Originais",
    hint: "Os seus textos",
    icon: PenLine,
  },
];

export function DashboardSidebar({
  user,
  preferences,
  section,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  section: DashboardSection;
}) {
  return (
    <aside className="flex w-full shrink-0 flex-col border-white/40 md:h-full md:w-72 md:border-r">
      <ProfileEditor user={user} preferences={preferences} />

      <nav
        aria-label="Seções do painel"
        className="flex gap-2 px-6 pb-2 sm:px-7 md:flex-col md:gap-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const active = section === item.id;
          const Icon = item.icon;

          return (
            <Link
              key={item.id}
              href={item.href}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-sm shadow-black/5 backdrop-blur-md transition md:flex-none",
                active
                  ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                  : "border-white/50 bg-white/50 hover:bg-white/70",
              )}
            >
              <Icon
                className="size-4 shrink-0 text-ink/70"
                strokeWidth={1.5}
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">
                  {item.label}
                </span>
                <span className="hidden truncate text-[11px] text-ink/50 md:block">
                  {item.hint}
                </span>
              </span>
              <span
                className={cn(
                  "ml-auto hidden h-1 w-6 rounded-full transition-colors md:block",
                  active ? "bg-ink" : "bg-ink/20",
                )}
              />
            </Link>
          );
        })}
      </nav>

      <form action={signOutToLogin} className="mt-auto p-6 sm:p-7">
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-white/50 bg-white/50 px-4 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
        >
          <LogOut className="size-4" strokeWidth={1.5} />
          Sair
        </button>
      </form>
    </aside>
  );
}

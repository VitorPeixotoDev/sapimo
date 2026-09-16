import Link from "next/link";
import { BookOpen, PenLine } from "lucide-react";
import {
  BibliotecaSectionNav,
  type BibliotecaAnchor,
} from "@/components/dashboard/biblioteca-section-nav";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import type { AuthUser } from "@/lib/auth/types";
import { buildLibraryShelf } from "@/lib/dashboard/library";
import {
  dashboardSectionHref,
  prefersAuthorLayout,
  type DashboardSection,
} from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    id: "originais" as const,
    label: "Originais",
    hint: "Os seus textos",
    group: "Escrever",
    icon: PenLine,
  },
  {
    id: "biblioteca" as const,
    label: "Biblioteca",
    hint: "Área do leitor",
    group: "Ler",
    icon: BookOpen,
  },
];

export function DashboardSidebar({
  user,
  preferences,
  section,
  hasSavedTastings = false,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  section: DashboardSection;
  hasSavedTastings?: boolean;
}) {
  const authorLayout = prefersAuthorLayout(preferences.primaryRole);
  const items = authorLayout
    ? NAV_ITEMS
    : [...NAV_ITEMS].reverse();
  const bibliotecaAnchors =
    !authorLayout && section === "biblioteca"
      ? bibliotecaSectionAnchors(
          preferences.favoriteAuthors,
          hasSavedTastings,
        )
      : [];

  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-white/40",
        authorLayout
          ? "h-full w-56 border-r sm:w-72"
          : "w-full md:h-full md:w-72 md:border-r",
        section === "biblioteca" && "max-md:hidden",
      )}
    >
      <ProfileEditor user={user} preferences={preferences} />

      <nav
        aria-label="Seções do painel"
        className={cn(
          "flex gap-2 px-6 pb-6 sm:px-7",
          authorLayout
            ? "min-h-0 flex-1 flex-col gap-6"
            : "md:min-h-0 md:flex-1 md:flex-col md:gap-6",
        )}
      >
        {items.map((item) => {
          const active = section === item.id;
          const quiet = authorLayout
            ? item.id === "biblioteca"
            : item.id === "originais";
          const Icon = item.icon;

          return (
            <div
              key={item.id}
              className={cn(
                "min-w-0",
                quiet && (authorLayout ? "mt-auto" : "md:mt-auto"),
                !authorLayout && "flex-1 md:flex-none",
              )}
            >
              <p
                className={cn(
                  "mb-2 text-[11px] font-medium tracking-[0.2em] uppercase",
                  quiet ? "text-ink/35" : "text-ink/45",
                  authorLayout ? "block" : "hidden md:block",
                )}
              >
                {item.group}
              </p>
              <Link
                href={dashboardSectionHref(item.id, preferences.primaryRole)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 items-center transition",
                  quiet
                    ? cn(
                        "gap-2 rounded-xl px-2 py-2 text-ink/55 hover:bg-white/40 hover:text-ink/80",
                        active && "bg-white/40 text-ink/80",
                      )
                    : cn(
                        "gap-3 rounded-2xl border px-3.5 py-3 shadow-sm shadow-black/5 backdrop-blur-md",
                        active
                          ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                          : "border-white/50 bg-white/50 hover:bg-white/70",
                      ),
                )}
              >
                <Icon
                  className={cn(
                    "shrink-0",
                    quiet ? "size-3.5" : "size-4 text-ink/70",
                  )}
                  strokeWidth={quiet ? 1.4 : 1.5}
                />
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block truncate",
                      quiet
                        ? "text-xs font-medium tracking-wide"
                        : "text-sm font-medium text-ink",
                    )}
                  >
                    {item.label}
                  </span>
                  {quiet ? null : (
                    <span className="hidden truncate text-[11px] text-ink/50 md:block">
                      {item.hint}
                    </span>
                  )}
                </span>
                {quiet ? null : (
                  <span
                    className={cn(
                      "ml-auto hidden h-1 w-6 rounded-full transition-colors md:block",
                      active ? "bg-ink" : "bg-ink/20",
                    )}
                  />
                )}
              </Link>
              {item.id === "biblioteca" && bibliotecaAnchors.length > 0 ? (
                <BibliotecaSectionNav items={bibliotecaAnchors} />
              ) : null}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

function bibliotecaSectionAnchors(
  favoriteAuthors: string[],
  hasSavedTastings: boolean,
): BibliotecaAnchor[] {
  const { favorites, discover } = buildLibraryShelf(favoriteAuthors);
  const items: BibliotecaAnchor[] = [
    { id: "biblioteca-degustacao", label: "Degustação" },
  ];

  if (hasSavedTastings) {
    items.push({ id: "biblioteca-salvos", label: "Salvos" });
  }

  if (favorites.length === 0) {
    items.push({ id: "biblioteca-estante", label: "Estante" });
  } else {
    items.push({ id: "biblioteca-cabeceira", label: "Cabeceira" });
    if (discover.length > 0) {
      items.push({ id: "biblioteca-descobrir", label: "Para descobrir" });
    }
  }

  return items;
}

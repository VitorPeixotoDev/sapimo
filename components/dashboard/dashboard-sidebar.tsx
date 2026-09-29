import Link from "next/link";
import {
  BookOpen,
  Globe,
  LayoutDashboard,
  MessageCircle,
  PenLine,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  BibliotecaSectionNav,
  type BibliotecaAnchor,
} from "@/components/dashboard/biblioteca-section-nav";
import { NoticeBadge } from "@/components/dashboard/notice-badge";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import type { AuthUser } from "@/lib/auth/types";
import { buildLibraryShelf } from "@/lib/dashboard/library";
import {
  dashboardSectionHref,
  prefersAuthorLayout,
  PRESENCE_NAV,
  READER_DIRECTORIES,
  SITE_HREF,
  type DashboardChrome,
} from "@/lib/dashboard/section";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const PRESENCE_ICONS = {
  loja: Store,
  clube: Users,
  painel: LayoutDashboard,
  comunidade: MessageCircle,
} as const;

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
  panelNotices = 0,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  section: DashboardChrome;
  panelNotices?: number;
}) {
  const authorLayout = prefersAuthorLayout(preferences.primaryRole);
  const items = authorLayout
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.id === "biblioteca");
  const bibliotecaAnchors =
    !authorLayout && section === "biblioteca"
      ? bibliotecaSectionAnchors(preferences.favoriteAuthors)
      : [];

  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-white/40",
        authorLayout
          ? "h-full w-56 border-r sm:w-72"
          : "w-full md:h-full md:w-72 md:border-r",
        (section === "biblioteca" ||
          section === "originais" ||
          section === "loja" ||
          section === "clube" ||
          section === "painel" ||
          section === "comunidade" ||
          section === "clubes" ||
          section === "comunidades" ||
          section === "carrinho") &&
          "max-md:hidden",
      )}
    >
      <ProfileEditor user={user} preferences={preferences} />

      <nav
        aria-label="Seções do painel"
        className={cn(
          "flex gap-2 px-6 pb-6 sm:px-7",
          authorLayout
            ? "min-h-0 flex-1 flex-col gap-6 overflow-y-auto"
            : "md:min-h-0 md:flex-1 md:flex-col md:gap-6",
        )}
      >
        {authorLayout ? (
          <div className="min-w-0">
            <p className="mb-2 text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
              Presença
            </p>
            <div className="flex flex-col gap-2">
              <PresenceLink
                href={SITE_HREF}
                label="Meu Site"
                hint="Página pública"
                icon={Globe}
              />
              {PRESENCE_NAV.map((item) => (
                <PresenceLink
                  key={item.id}
                  href={item.href}
                  label={item.label}
                  hint={item.hint}
                  icon={PRESENCE_ICONS[item.id]}
                  active={section === item.id}
                  notices={item.id === "painel" ? panelNotices : 0}
                />
              ))}
            </div>
          </div>
        ) : null}
        {items.map((item) => {
          const active = section === item.id;
          const quiet = authorLayout && item.id === "biblioteca";
          const Icon = item.icon;

          return (
            <div
              key={item.id}
              className={cn(
                "min-w-0",
                quiet && "mt-auto",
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
                href={dashboardSectionHref(item.id)}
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
              {item.id === "biblioteca" ? (
                <div className={cn("flex flex-col", quiet ? "mt-1 gap-1" : "mt-2 gap-2")}>
                  {READER_DIRECTORIES.map((directory) => {
                    const DirectoryIcon =
                      directory.id === "clubes" ? Users : MessageCircle;
                    const directoryActive = section === directory.id;
                    return (
                      <Link
                        key={directory.id}
                        href={directory.href}
                        aria-current={directoryActive ? "page" : undefined}
                        className={cn(
                          "flex min-w-0 items-center transition",
                          quiet
                            ? cn(
                                "gap-2 rounded-xl px-2 py-2 text-ink/55 hover:bg-white/40 hover:text-ink/80",
                                directoryActive && "bg-white/40 text-ink/80",
                              )
                            : cn(
                                "gap-3 rounded-2xl border px-3.5 py-3 shadow-sm shadow-black/5 backdrop-blur-md",
                                directoryActive
                                  ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                                  : "border-white/50 bg-white/50 hover:bg-white/70",
                              ),
                        )}
                      >
                        <DirectoryIcon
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
                            {directory.label}
                          </span>
                          {quiet ? null : (
                            <span className="hidden truncate text-[11px] text-ink/50 md:block">
                              {directory.hint}
                            </span>
                          )}
                        </span>
                        {quiet ? null : (
                          <span
                            className={cn(
                              "ml-auto hidden h-1 w-6 rounded-full transition-colors md:block",
                              directoryActive ? "bg-ink" : "bg-ink/20",
                            )}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

function PresenceLink({
  href,
  label,
  hint,
  icon: Icon,
  active = false,
  notices = 0,
}: {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  active?: boolean;
  notices?: number;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-sm shadow-black/5 ring-1 backdrop-blur-md transition",
        active
          ? "border-ink/25 bg-white/80 ring-ink/15"
          : "border-ink/15 bg-[#f4f1e1]/70 ring-ink/10 hover:bg-[#f4f1e1]",
      )}
    >
      <Icon className="size-4 shrink-0 text-ink/70" strokeWidth={1.5} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-ink">{label}</span>
        <span className="hidden truncate text-[11px] text-ink/50 md:block">
          {hint}
        </span>
      </span>
      {notices > 0 ? (
        <NoticeBadge count={notices} />
      ) : (
        <span
          className={cn(
            "ml-auto hidden h-1 w-6 rounded-full md:block",
            active ? "bg-ink" : "bg-ink/25",
          )}
        />
      )}
    </Link>
  );
}

function bibliotecaSectionAnchors(
  favoriteAuthors: string[],
): BibliotecaAnchor[] {
  const { discover } = buildLibraryShelf(favoriteAuthors);
  const items: BibliotecaAnchor[] = [
    { id: "biblioteca-degustacao", label: "Degustação" },
    { id: "biblioteca-estante", label: "Biblioteca" },
  ];

  if (discover.length > 0) {
    items.push({ id: "biblioteca-descobrir", label: "Para descobrir" });
  }

  return items;
}

"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import {
  BookHeart,
  BookOpen,
  ChevronDown,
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
import { DesktopInstallControl } from "@/components/pwa/desktop-install-control";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import type { AuthUser } from "@/lib/auth/types";
import { buildLibraryShelf } from "@/lib/dashboard/library";
import {
  type DashboardNavSectionId,
  type DashboardNavSections,
} from "@/lib/dashboard/nav-sections";
import {
  dashboardSectionHref,
  prefersAuthorLayout,
  PRESENCE_NAV,
  READER_DIRECTORIES,
  SITE_HREF,
  type DashboardChrome,
  type ReaderDirectoryId,
} from "@/lib/dashboard/section";
import {
  SubscriberPaywallLabel,
  useSubscriberAccess,
} from "@/components/subscription/subscriber-access";
import { updateDashboardNavSections } from "@/src/actions/dashboard-nav";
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
  communityNotices = 0,
  sections: initialSections,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  section: DashboardChrome;
  panelNotices?: number;
  communityNotices?: number;
  sections: DashboardNavSections;
}) {
  const authorLayout = prefersAuthorLayout(preferences.primaryRole);
  const { subscriberAuthors, openPaywall } = useSubscriberAccess();
  const subscriptionLocked = !subscriberAuthors;
  const [sections, setSections] = useState(initialSections);
  const sectionsRef = useRef(initialSections);
  const saveTicket = useRef(0);
  const [, startTransition] = useTransition();
  const incoming = navKey(initialSections);
  const [synced, setSynced] = useState(incoming);
  if (incoming !== synced) {
    setSynced(incoming);
    setSections(initialSections);
    sectionsRef.current = initialSections;
  }

  function toggleSection(id: DashboardNavSectionId) {
    const previous = sectionsRef.current;
    const next = { ...previous, [id]: !previous[id] };
    sectionsRef.current = next;
    setSections(next);
    const ticket = ++saveTicket.current;
    startTransition(async () => {
      try {
        const ok = await updateDashboardNavSections(next);
        if (!ok && ticket === saveTicket.current) {
          sectionsRef.current = previous;
          setSections(previous);
        }
      } catch {
        if (ticket === saveTicket.current) {
          sectionsRef.current = previous;
          setSections(previous);
        }
      }
    });
  }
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
          section === "resenhas" ||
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
            ? "min-h-0 flex-1 flex-col gap-2 overflow-y-auto"
            : "md:min-h-0 md:flex-1 md:flex-col md:gap-2",
        )}
      >
        {authorLayout ? (
          <NavCategory
            id="presenca"
            label="Presença"
            open={sections.presenca}
            authorLayout={authorLayout}
            onToggle={() => toggleSection("presenca")}
            className="min-w-0"
          >
            <div className="flex flex-col gap-2">
              <PresenceLink
                href={SITE_HREF}
                label="Meu Site"
                hint="Página pública"
                icon={Globe}
                locked={subscriptionLocked}
                onLocked={openPaywall}
              />
              {PRESENCE_NAV.map((item) => (
                <PresenceLink
                  key={item.id}
                  href={item.href}
                  label={item.label}
                  hint={item.hint}
                  icon={PRESENCE_ICONS[item.id]}
                  active={section === item.id}
                  locked={
                    subscriptionLocked &&
                    (item.id === "loja" || item.id === "painel" || item.id === "clube")
                  }
                  onLocked={openPaywall}
                  notices={
                    item.id === "painel"
                      ? panelNotices
                      : item.id === "comunidade"
                        ? communityNotices
                        : 0
                  }
                  noticeArea={item.id === "comunidade" ? "nas Comunidades" : undefined}
                  noticeNoun={item.id === "comunidade" ? "notificação" : undefined}
                />
              ))}
            </div>
          </NavCategory>
        ) : null}
        {items.map((item) => {
          const active = section === item.id;
          const Icon = item.icon;

          return (
            <NavCategory
              key={item.id}
              id={item.id === "originais" ? "escrever" : "ler"}
              label={item.group}
              open={sections[item.id === "originais" ? "escrever" : "ler"]}
              authorLayout={authorLayout}
              onToggle={() => toggleSection(item.id === "originais" ? "escrever" : "ler")}
              className={cn("min-w-0", !authorLayout && "flex-1 md:flex-none")}
            >
              <Link
                href={dashboardSectionHref(item.id)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-sm shadow-black/5 backdrop-blur-md transition",
                  active
                    ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                    : "border-white/50 bg-white/50 hover:bg-white/70",
                )}
              >
                <Icon className="size-4 shrink-0 text-ink/70" strokeWidth={1.5} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">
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
              {item.id === "biblioteca" && bibliotecaAnchors.length > 0 ? (
                <BibliotecaSectionNav items={bibliotecaAnchors} />
              ) : null}
              {item.id === "biblioteca" ? (
                <div className="mt-2 flex flex-col gap-2">
                  {READER_DIRECTORIES.map((directory) => {
                    const DirectoryIcon = DIRECTORY_ICONS[directory.id];
                    const directoryActive = section === directory.id;
                    return (
                      <Link
                        key={directory.id}
                        href={directory.href}
                        aria-current={directoryActive ? "page" : undefined}
                        className={cn(
                          "flex min-w-0 items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-sm shadow-black/5 backdrop-blur-md transition",
                          directoryActive
                            ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                            : "border-white/50 bg-white/50 hover:bg-white/70",
                        )}
                      >
                        <DirectoryIcon
                          className="size-4 shrink-0 text-ink/70"
                          strokeWidth={1.5}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-ink">
                            {directory.label}
                          </span>
                          <span className="hidden truncate text-[11px] text-ink/50 md:block">
                            {directory.hint}
                          </span>
                        </span>
                        {directory.id === "comunidades" && communityNotices > 0 ? (
                          <NoticeBadge
                            count={communityNotices}
                            area="nas Comunidades"
                            noun="notificação"
                          />
                        ) : (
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
            </NavCategory>
          );
        })}
      </nav>
      <DesktopInstallControl />
    </aside>
  );
}

const DIRECTORY_ICONS = {
  clubes: Users,
  comunidades: MessageCircle,
  resenhas: BookHeart,
} as const satisfies Record<ReaderDirectoryId, LucideIcon>;

function navKey(sections: DashboardNavSections) {
  return `${sections.presenca}:${sections.escrever}:${sections.ler}`;
}

function NavCategory({
  id,
  label,
  open,
  authorLayout,
  className,
  onToggle,
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  authorLayout: boolean;
  className?: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  const panelId = `dashboard-nav-${id}`;

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={cn(
          "w-full items-center justify-between gap-3 text-left transition",
          open
            ? "mb-2 text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase"
            : "rounded-2xl border border-white/50 bg-white/50 px-3.5 py-3 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md hover:bg-white/70",
          authorLayout ? "flex" : "hidden md:flex",
        )}
      >
        {label}
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 transition-transform",
            !open && "-rotate-90",
          )}
          strokeWidth={1.6}
          aria-hidden
        />
      </button>
      <div id={panelId} className={cn(!open && "md:hidden")}>
        {children}
      </div>
    </div>
  );
}

function PresenceLink({
  href,
  label,
  hint,
  icon: Icon,
  active = false,
  notices = 0,
  noticeArea,
  noticeNoun,
  locked = false,
  onLocked,
}: {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  active?: boolean;
  notices?: number;
  noticeArea?: string;
  noticeNoun?: "aviso" | "notificação";
  locked?: boolean;
  onLocked?: () => void;
}) {
  const className = cn(
    "flex min-w-0 items-center gap-3 rounded-2xl border px-3.5 py-3 text-left shadow-sm shadow-black/5 ring-1 backdrop-blur-md transition",
    active
      ? "border-ink/25 bg-white/80 ring-ink/15"
      : "border-ink/15 bg-[#f4f1e1]/70 ring-ink/10 hover:bg-[#f4f1e1]",
  );
  const body = (
    <>
      <Icon className="size-4 shrink-0 text-ink/70" strokeWidth={1.5} />
      <span className="min-w-0">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-ink">{label}</span>
          {locked ? <SubscriberPaywallLabel /> : null}
        </span>
        <span className="hidden truncate text-[11px] text-ink/50 md:block">
          {locked ? "Liberada via pagamento" : hint}
        </span>
      </span>
      {notices > 0 ? (
        <NoticeBadge count={notices} area={noticeArea} noun={noticeNoun} />
      ) : (
        <span
          className={cn(
            "ml-auto hidden h-1 w-6 rounded-full md:block",
            active ? "bg-ink" : "bg-ink/25",
          )}
        />
      )}
    </>
  );

  if (locked) {
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${label}. Liberada via pagamento.`}
        onClick={onLocked}
        className={className}
      >
        {body}
      </button>
    );
  }

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={className}>
      {body}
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

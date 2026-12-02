"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookHeart,
  BookOpen,
  LayoutDashboard,
  Globe,
  Menu,
  MessageCircle,
  PenLine,
  Store,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  BIBLIOTECA_HREF,
  matchesDashboardPath,
  ORIGINAIS_HREF,
  PRESENCE_NAV,
  READER_DIRECTORIES,
  SITE_HREF,
  type PresencePageId,
  type ReaderDirectoryId,
} from "@/lib/dashboard/section";
import { NoticeBadge } from "@/components/dashboard/notice-badge";
import {
  SubscriberPaywallLabel,
  useSubscriberAccess,
} from "@/components/subscription/subscriber-access";
import { cn } from "@/lib/utils";

const AREAS = [
  {
    id: "author",
    href: ORIGINAIS_HREF,
    label: "Autor",
    hint: "Seus textos",
    icon: PenLine,
  },
  {
    id: "reader",
    href: BIBLIOTECA_HREF,
    label: "Leitor",
    hint: "A biblioteca",
    icon: BookOpen,
  },
] as const;

const PRESENCE_ICONS = {
  loja: Store,
  clube: Users,
  painel: LayoutDashboard,
  comunidade: MessageCircle,
} as const;

const DIRECTORY_ICONS = {
  clubes: Users,
  comunidades: MessageCircle,
  resenhas: BookHeart,
} as const satisfies Record<ReaderDirectoryId, LucideIcon>;

export function MobileAreaMenu({
  authorLayout = true,
  panelNotices = 0,
  communityNotices = 0,
}: {
  authorLayout?: boolean;
  panelNotices?: number;
  communityNotices?: number;
}) {
  const pathname = usePathname();
  const { subscriberAuthors, openPaywall } = useSubscriberAccess();
  const directoryId =
    READER_DIRECTORIES.find((item) => matchesDashboardPath(pathname, item.href))?.id ??
    null;
  const presenceId =
    PRESENCE_NAV.find((item) => matchesDashboardPath(pathname, item.href))?.id ?? null;
  const authorArea =
    directoryId === null &&
    presenceId === null &&
    matchesDashboardPath(pathname, ORIGINAIS_HREF);
  const libraryActive =
    pathname === BIBLIOTECA_HREF || pathname.startsWith("/dashboard/autor");
  const [open, setOpen] = useState(false);
  const [menuBox, setMenuBox] = useState<{ top: number; left: number } | null>(
    null,
  );
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  function close() {
    setOpen(false);
  }

  function toggle() {
    if (open) {
      close();
      return;
    }
    const box = buttonRef.current?.getBoundingClientRect();
    if (!box) return;
    setMenuBox({ top: box.bottom + 8, left: box.left });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      close();
      buttonRef.current?.focus();
    }

    function onDismiss() {
      close();
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onDismiss);
    document.addEventListener("scroll", onDismiss, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onDismiss);
      document.removeEventListener("scroll", onDismiss, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Abrir menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
        className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-white/60"
      >
        {open ? (
          <X className="size-5" strokeWidth={1.6} />
        ) : (
          <Menu className="size-5" strokeWidth={1.6} />
        )}
        {communityNotices > 0 ? (
          <NoticeBadge
            count={communityNotices}
            area="nas Comunidades"
            noun="notificação"
            className="absolute top-1 right-1"
          />
        ) : null}
      </button>
      {open && menuBox
        ? createPortal(
            <AreaMenu
              id={menuId}
              top={menuBox.top}
              left={menuBox.left}
              authorLayout={authorLayout}
              authorArea={authorArea}
              libraryActive={libraryActive}
              presenceId={presenceId}
              directoryId={directoryId}
              panelNotices={panelNotices}
              communityNotices={communityNotices}
              siteActive={matchesDashboardPath(pathname, SITE_HREF)}
              subscriptionLocked={!subscriberAuthors}
              onLocked={openPaywall}
              onClose={close}
            />,
            document.body,
          )
        : null}
    </>
  );
}

function AreaMenu({
  id,
  top,
  left,
  authorLayout,
  authorArea,
  libraryActive,
  presenceId,
  directoryId,
  panelNotices,
  communityNotices,
  siteActive,
  subscriptionLocked,
  onLocked,
  onClose,
}: {
  id: string;
  top: number;
  left: number;
  authorLayout: boolean;
  authorArea: boolean;
  libraryActive: boolean;
  presenceId: PresencePageId | null;
  directoryId: ReaderDirectoryId | null;
  panelNotices: number;
  communityNotices: number;
  siteActive: boolean;
  subscriptionLocked: boolean;
  onLocked: () => void;
  onClose: () => void;
}) {
  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Fechar menu"
        className="fixed inset-0 z-40"
        onClick={onClose}
      />
      <div
        id={id}
        role="menu"
        aria-label="Menu"
        style={{ top, left }}
        className="fixed z-50 w-64 rounded-3xl border border-white/60 bg-white/95 p-2 shadow-[0_12px_40px_rgba(35,36,33,0.12)] backdrop-blur-lg"
      >
        {authorLayout ? (
          <>
            <p className="px-3 pt-2 pb-1 text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
              Trocar de área
            </p>
            <ul>
              {AREAS.map((area) => (
                <li key={area.id}>
                  <AreaLink
                    href={area.href}
                    label={area.label}
                    hint={area.hint}
                    icon={area.icon}
                    active={
                      area.id === "author"
                        ? authorArea
                        : directoryId === null && presenceId === null && !authorArea
                    }
                    onClose={onClose}
                  />
                </li>
              ))}
            </ul>
            <div className="mx-2 my-1 h-px bg-ink/10" />
            <p className="px-3 pt-2 pb-1 text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
              Presença
            </p>
            <ul>
              <li>
                <AreaLink
                  href={SITE_HREF}
                  label="Meu Site"
                  hint="Página pública"
                  icon={Globe}
                  active={siteActive}
                  locked={subscriptionLocked}
                  onLocked={onLocked}
                  onClose={onClose}
                />
              </li>
              {PRESENCE_NAV.map((item) => (
                <li key={item.id}>
                  <AreaLink
                    href={item.href}
                    label={item.label}
                    hint={item.hint}
                    icon={PRESENCE_ICONS[item.id]}
                    active={presenceId === item.id}
                    locked={
                      subscriptionLocked &&
                      (item.id === "loja" || item.id === "painel" || item.id === "clube")
                    }
                    onLocked={onLocked}
                    notices={
                      item.id === "painel"
                        ? panelNotices
                        : item.id === "comunidade"
                          ? communityNotices
                          : 0
                    }
                    noticeArea={item.id === "comunidade" ? "nas Comunidades" : undefined}
                    noticeNoun={item.id === "comunidade" ? "notificação" : undefined}
                    onClose={onClose}
                  />
                </li>
              ))}
            </ul>
            <div className="mx-2 my-1 h-px bg-ink/10" />
          </>
        ) : null}
        <p className="px-3 pt-2 pb-1 text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
          Ler
        </p>
        <ul>
          {authorLayout ? null : (
            <li>
              <AreaLink
                href={BIBLIOTECA_HREF}
                label="Biblioteca"
                hint="A estante"
                icon={BookOpen}
                active={libraryActive}
                onClose={onClose}
              />
            </li>
          )}
          {READER_DIRECTORIES.map((item) => (
            <li key={item.id}>
              <AreaLink
                href={item.href}
                label={item.label}
                hint={item.hint}
                icon={DIRECTORY_ICONS[item.id]}
                active={directoryId === item.id}
                notices={item.id === "comunidades" ? communityNotices : 0}
                noticeArea={item.id === "comunidades" ? "nas Comunidades" : undefined}
                noticeNoun={item.id === "comunidades" ? "notificação" : undefined}
                onClose={onClose}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AreaLink({
  href,
  label,
  hint,
  icon: Icon,
  active,
  notices = 0,
  noticeArea,
  noticeNoun,
  locked = false,
  onLocked,
  onClose,
}: {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  active: boolean;
  notices?: number;
  noticeArea?: string;
  noticeNoun?: "aviso" | "notificação";
  locked?: boolean;
  onLocked?: () => void;
  onClose: () => void;
}) {
  const className = cn(
    "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition",
    active ? "bg-white shadow-sm ring-1 ring-ink/15" : "hover:bg-white/70",
  );
  const body = (
    <>
      <Icon className="size-4 shrink-0 text-ink/70" strokeWidth={1.6} />
      <span className="min-w-0">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-ink">{label}</span>
          {locked ? <SubscriberPaywallLabel /> : null}
        </span>
        <span className="block text-[11px] text-ink/50">
          {locked ? "Liberada via pagamento" : hint}
        </span>
      </span>
      {notices > 0 ? (
        <NoticeBadge count={notices} area={noticeArea} noun={noticeNoun} />
      ) : (
        <span
          className={cn(
            "ml-auto h-1 w-6 rounded-full",
            active ? "bg-ink" : "bg-ink/15",
          )}
        />
      )}
    </>
  );

  if (locked) {
    return (
      <button
        type="button"
        role="menuitem"
        aria-haspopup="dialog"
        aria-label={`${label}. Liberada via pagamento.`}
        onClick={() => {
          onLocked?.();
          onClose();
        }}
        className={className}
      >
        {body}
      </button>
    );
  }

  return (
    <Link
      href={href}
      role="menuitem"
      aria-current={active ? "page" : undefined}
      onClick={onClose}
      className={className}
    >
      {body}
    </Link>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Menu, PenLine, X, type LucideIcon } from "lucide-react";
import { BIBLIOTECA_HREF, ORIGINAIS_HREF, SITE_HREF } from "@/lib/dashboard/section";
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

export function MobileAreaMenu() {
  const pathname = usePathname();
  const authorArea =
    pathname.startsWith(ORIGINAIS_HREF) || pathname.startsWith(SITE_HREF);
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
        aria-label="Trocar entre autor e leitor"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-white/60"
      >
        {open ? (
          <X className="size-5" strokeWidth={1.6} />
        ) : (
          <Menu className="size-5" strokeWidth={1.6} />
        )}
      </button>
      {open && menuBox
        ? createPortal(
            <AreaMenu
              id={menuId}
              top={menuBox.top}
              left={menuBox.left}
              authorArea={authorArea}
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
  authorArea,
  onClose,
}: {
  id: string;
  top: number;
  left: number;
  authorArea: boolean;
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
        aria-label="Trocar de área"
        style={{ top, left }}
        className="fixed z-50 w-60 rounded-3xl border border-white/60 bg-white/95 p-2 shadow-[0_12px_40px_rgba(35,36,33,0.12)] backdrop-blur-lg"
      >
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
                active={area.id === "author" ? authorArea : !authorArea}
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
  onClose,
}: {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  active: boolean;
  onClose: () => void;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      aria-current={active ? "page" : undefined}
      onClick={onClose}
      className={cn(
        "flex items-center gap-3 rounded-2xl px-3 py-3 transition",
        active ? "bg-white shadow-sm ring-1 ring-ink/15" : "hover:bg-white/70",
      )}
    >
      <Icon className="size-4 shrink-0 text-ink/70" strokeWidth={1.6} />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="block text-[11px] text-ink/50">{hint}</span>
      </span>
      <span
        className={cn(
          "ml-auto h-1 w-6 rounded-full",
          active ? "bg-ink" : "bg-ink/15",
        )}
      />
    </Link>
  );
}

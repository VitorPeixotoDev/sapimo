"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Globe, PenLine, Store, type LucideIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BIBLIOTECA_HREF,
  LOJA_HREF,
  ORIGINAIS_HREF,
  SITE_HREF,
} from "@/lib/dashboard/section";
import {
  SubscriberPaywallLabel,
  useSubscriberAccess,
} from "@/components/subscription/subscriber-access";
import { cn } from "@/lib/utils";

const TABS = [
  { href: SITE_HREF, label: "Meu Site", icon: Globe },
  { href: LOJA_HREF, label: "Loja do Autor", icon: Store },
  { href: ORIGINAIS_HREF, label: "Originais", icon: PenLine },
  { href: BIBLIOTECA_HREF, label: "Biblioteca", icon: BookOpen },
] as const;

export function showsAuthorMobileTabs(pathname: string) {
  return (
    pathname === LOJA_HREF ||
    pathname.startsWith(`${LOJA_HREF}/`) ||
    pathname === ORIGINAIS_HREF ||
    pathname.startsWith(`${ORIGINAIS_HREF}/`)
  );
}

function tabActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AuthorMobileTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const { subscriberAuthors, openPaywall } = useSubscriberAccess();
  const [readerConfirm, setReaderConfirm] = useState(false);

  if (!showsAuthorMobileTabs(pathname)) return null;

  function confirmReaderArea() {
    setReaderConfirm(false);
    router.push(BIBLIOTECA_HREF);
  }

  return (
    <>
      <nav
        aria-label="Seções do painel"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <ul className="pointer-events-auto inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/60 bg-white/90 p-1.5 shadow-[0_8px_24px_rgba(35,36,33,0.08)] backdrop-blur-md scrollbar-none">
          {TABS.map((item) => (
            <li key={item.href} className="shrink-0">
              {item.href === BIBLIOTECA_HREF ? (
                <TabLink
                  href={item.href}
                  icon={item.icon}
                  label={item.label}
                  active={false}
                  onConfirm={() => setReaderConfirm(true)}
                />
              ) : (
                <TabLink
                  href={item.href}
                  icon={item.icon}
                  label={item.label}
                  active={tabActive(pathname, item.href)}
                  locked={
                    !subscriberAuthors &&
                    (item.href === SITE_HREF || item.href === LOJA_HREF)
                  }
                  onLocked={openPaywall}
                />
              )}
            </li>
          ))}
        </ul>
      </nav>
      <ReaderAreaConfirm
        open={readerConfirm}
        onOpenChange={setReaderConfirm}
        onConfirm={confirmReaderArea}
      />
    </>
  );
}

function TabLink({
  href,
  icon: Icon,
  label,
  active,
  locked = false,
  onLocked,
  onConfirm,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  active: boolean;
  locked?: boolean;
  onLocked?: () => void;
  onConfirm?: () => void;
}) {
  const className = cn(
    "flex items-center gap-1.5 rounded-full px-3 py-2.5 transition-colors",
    active
      ? "bg-white text-ink shadow-sm ring-1 ring-ink/15"
      : "text-ink/40 active:bg-ink/5",
  );
  const body = (
    <>
      <Icon
        className={cn(
          "size-4 shrink-0",
          active && "fill-current [fill-opacity:0.22]",
        )}
        strokeWidth={1.7}
        aria-hidden
      />
      <span className="text-[12px] font-medium tracking-tight whitespace-nowrap">
        {label}
      </span>
      {locked ? <SubscriberPaywallLabel /> : null}
    </>
  );

  if (locked || onConfirm) {
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={
          onConfirm ? `${label}. Ir para a área de leitor.` : `${label}. Liberada via pagamento.`
        }
        onClick={onConfirm ?? onLocked}
        className={className}
      >
        {body}
      </button>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {body}
    </Link>
  );
}

function ReaderAreaConfirm({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ir para a área de leitor?</DialogTitle>
          <DialogDescription>
            A Biblioteca fica na área de leitor. Confirme para sair da área de autor.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-ink/15 bg-white px-4 text-sm text-ink/70 transition hover:bg-white/80 sm:w-auto"
          >
            Continuar na área de autor
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-4 text-sm font-medium text-paper transition hover:opacity-90 sm:w-auto"
          >
            Ir para a área de leitor
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

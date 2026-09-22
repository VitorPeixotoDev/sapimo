"use client";

import Link from "next/link";
import { BookOpen, FileText, Globe, Loader2, PenLine, Plus, type LucideIcon } from "lucide-react";
import { MobileAreaMenu } from "@/components/dashboard/mobile-area-menu";
import { OriginalCard } from "@/components/dashboard/original-card";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import { WritingActivityMobile } from "@/components/dashboard/writing-activity-mobile";
import type { AuthUser } from "@/lib/auth/types";
import {
  BIBLIOTECA_HREF,
  ORIGINAIS_HREF,
  SITE_HREF,
} from "@/lib/dashboard/section";
import type { DocumentListItem } from "@/lib/documents/types";
import type { LiteraryPreferences } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const TABS = [
  { href: SITE_HREF, label: "Meu Site", icon: Globe },
  { href: ORIGINAIS_HREF, label: "Originais", icon: PenLine },
  { href: BIBLIOTECA_HREF, label: "Biblioteca", icon: BookOpen },
] as const;

export function OriginaisMobile({
  user,
  preferences,
  documents,
  dailyWords,
  isCreating,
  isImporting,
  pendingId,
  onOpenPicker,
  onDelete,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  documents: DocumentListItem[];
  dailyWords: { date: string; words: number }[];
  isCreating: boolean;
  isImporting: boolean;
  pendingId: string | null;
  onOpenPicker: () => void;
  onDelete: (doc: DocumentListItem) => Promise<void>;
}) {
  return (
    <div className="flex flex-col md:hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-white/45 py-3 pr-4 pl-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg">
        <div className="flex min-w-0 items-center gap-1">
          <MobileAreaMenu />
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Originais
          </p>
        </div>
        <ProfileEditor user={user} preferences={preferences} variant="avatar" />
      </header>

      <div className="flex flex-col gap-8 px-4 pt-2">
        <WritingActivityMobile records={dailyWords} />

        <section className="flex flex-col">
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Originais
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">
            Os seus textos, só seus
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">
            Rascunhos e obras em andamento. Nada daqui aparece na estante de
            outra pessoa.
          </p>
          <button
            type="button"
            onClick={onOpenPicker}
            disabled={isCreating}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition active:opacity-90 disabled:opacity-50"
          >
            {isCreating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" strokeWidth={1.6} />
            )}
            Novo original
          </button>

          {isImporting ? (
            <p className="mt-6 text-sm text-ink/60">Sincronizando textos locais…</p>
          ) : documents.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/50 px-6 py-14 text-center shadow-sm shadow-black/5 backdrop-blur-md">
              <FileText className="size-8 text-ink/35" strokeWidth={1.4} />
              <p className="mt-4 text-base font-medium text-ink">
                Nenhum original ainda
              </p>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink/65">
                Crie o primeiro texto para abrir o editor com a estrutura já
                pronta.
              </p>
            </div>
          ) : (
            <ul className="mt-6 grid gap-3">
              {documents.map((doc) => (
                <li key={doc.id}>
                  <OriginalCard
                    document={doc}
                    deleting={pendingId === doc.id}
                    disabled={pendingId !== null}
                    onDelete={onDelete}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div
          aria-hidden
          className="h-[calc(8.5rem+env(safe-area-inset-bottom))] w-full shrink-0"
        />
      </div>

      <nav
        aria-label="Seções do painel"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <ul className="pointer-events-auto inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/60 bg-white/90 p-1.5 shadow-[0_8px_24px_rgba(35,36,33,0.08)] backdrop-blur-md scrollbar-none">
          {TABS.map((item) => (
            <li key={item.href} className="shrink-0">
              <TabLink
                href={item.href}
                icon={item.icon}
                label={item.label}
                active={item.href === ORIGINAIS_HREF}
              />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function TabLink({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-2.5 transition-colors",
        active
          ? "bg-white text-ink shadow-sm ring-1 ring-ink/15"
          : "text-ink/40 active:bg-ink/5",
      )}
    >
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
    </Link>
  );
}

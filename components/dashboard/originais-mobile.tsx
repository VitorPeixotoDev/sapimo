"use client";

import Link from "next/link";
import { BookOpen, Globe, Loader2, PenLine, Plus, Store, Users, type LucideIcon } from "lucide-react";
import { Gaveteiro } from "@/components/dashboard/gaveteiro";
import { WritingActivityMobile } from "@/components/dashboard/writing-activity-mobile";
import {
  BIBLIOTECA_HREF,
  LOJA_HREF,
  ORIGINAIS_HREF,
  SITE_HREF,
} from "@/lib/dashboard/section";
import type { DocumentListItem } from "@/lib/documents/types";
import { NOTES_DRAWER_ID, type NoteListItem } from "@/lib/notes/types";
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

export function OriginaisMobile({
  documents,
  notes,
  dailyWords,
  isCreating,
  isImporting,
  pendingId,
  initialDrawer,
  betaPick,
  betaCommentCounts = {},
  onToggleBetaPick,
  onBetaPick,
  onOpenPicker,
  onDelete,
  onDeleteNote,
}: {
  documents: DocumentListItem[];
  notes: NoteListItem[];
  dailyWords: { date: string; words: number }[];
  isCreating: boolean;
  isImporting: boolean;
  pendingId: string | null;
  initialDrawer?: typeof NOTES_DRAWER_ID;
  betaPick: boolean;
  betaCommentCounts?: Record<string, number>;
  onToggleBetaPick: () => void;
  onBetaPick: (doc: DocumentListItem) => void;
  onOpenPicker: () => void;
  onDelete: (doc: DocumentListItem) => Promise<void>;
  onDeleteNote: (note: NoteListItem) => Promise<void>;
}) {
  const { subscriberAuthors, openPaywall } = useSubscriberAccess();

  return (
    <div className="flex flex-col md:hidden">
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
            {betaPick
              ? "Escolha o card do texto. Depois você libera a obra inteira ou só os capítulos para os leitores beta."
              : "Rascunhos e obras em andamento. Nada daqui aparece na estante de outra pessoa."}
          </p>
          <button
            type="button"
            aria-pressed={betaPick}
            onClick={onToggleBetaPick}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/50 bg-white/70 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5"
          >
            <Users className="size-4" strokeWidth={1.6} />
            {betaPick ? "Cancelar escolha" : "Leitores beta"}
          </button>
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
          ) : null}
          <div className="mt-6">
            <Gaveteiro
              documents={documents}
              notes={notes}
              pendingId={pendingId}
              initialDrawer={initialDrawer}
              betaPick={betaPick}
              betaCommentCounts={betaCommentCounts}
              onBetaPick={onBetaPick}
              onDelete={onDelete}
              onDeleteNote={onDeleteNote}
            />
          </div>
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
                locked={
                  !subscriberAuthors &&
                  (item.href === SITE_HREF || item.href === LOJA_HREF)
                }
                onLocked={openPaywall}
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
  locked = false,
  onLocked,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  active: boolean;
  locked?: boolean;
  onLocked?: () => void;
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

"use client";

import Link from "next/link";
import { ArrowLeft, Monitor } from "lucide-react";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";

export function MobileTramaUnavailable({ documentId }: { documentId: string }) {
  return (
    <div className="flex min-h-dvh flex-col bg-linear-to-br from-paper via-paper to-ink/20 px-5 py-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Link
        href={ORIGINAIS_HREF}
        className="inline-flex w-fit items-center gap-2 rounded-2xl border border-white/50 bg-white/60 px-3 py-2 text-sm text-ink"
      >
        <ArrowLeft className="size-4" strokeWidth={1.6} />
        Originais
      </Link>
      <div className="mt-8 rounded-3xl border border-white/50 bg-white/75 p-6 shadow-sm shadow-black/5">
        <Monitor className="size-6 text-ink/55" strokeWidth={1.5} />
        <h1 className="mt-4 text-2xl font-medium tracking-tight text-ink">
          A trama fica no computador
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          Personagens, cenas e o quadro da trama pedem o escritório completo.
          No celular e no tablet, mesmo com a tela deitada, esse caminho fica
          fechado. O texto segue no editor simples.
        </p>
        <Link
          href={`/editor/${documentId}`}
          className="mt-6 inline-flex h-12 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper"
        >
          Abrir o editor simples
        </Link>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles } from "lucide-react";
import { SAPIENTE_LABEL } from "@/lib/sapiente/constants";

export function SapienteIntroDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: (hideNextTime: boolean) => void;
  onConfirm: (hideNextTime: boolean) => void;
}) {
  const titleId = useId();
  const [hideNextTime, setHideNextTime] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel(hideNextTime);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hideNextTime, onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel(hideNextTime);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          {SAPIENTE_LABEL}
        </p>
        <h2
          id={titleId}
          className="mt-2 text-2xl font-medium tracking-tight text-ink"
        >
          O que o Sapiente faz
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          O Sapiente lê os cartões e as ligações deste capítulo — personagem,
          cena e cenário — junto com as suas predileções literárias. A partir
          disso, sugere tom, ritmo e ao menos duas
          continuações, e preenche essas notas no capítulo em Estrutura. As
          notas não entram na contagem de palavras.
        </p>
        <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-ink/70">
          <input
            type="checkbox"
            checked={hideNextTime}
            onChange={(event) => setHideNextTime(event.target.checked)}
            className="mt-0.5 size-4 rounded border-ink/30 accent-ink"
          />
          <span>Não mostrar mais estas informações</span>
        </label>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onCancel(hideNextTime)}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(hideNextTime)}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
          >
            <Sparkles className="size-4" strokeWidth={1.6} />
            Pedir briefing
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { SapoMark } from "@/components/editor/sapo-mark";
import { AuthorSearch } from "@/components/onboarding/author-search";
import {
  MAX_BRIEFING_TONES,
  STORY_GENRES,
  STORY_GENRE_LABELS,
  STORY_TONES,
  STORY_TONE_LABELS,
  type StoryGenre,
  type StoryTone,
} from "@/lib/sapiente/briefing-style";
import { cn } from "@/lib/utils";

export function SapienteIntroDialog({
  favoriteAuthors,
  onCancel,
  onConfirm,
}: {
  favoriteAuthors: string[];
  onCancel: () => void;
  onConfirm: (input: {
    referenceAuthors: string[];
    genre: StoryGenre;
    tones: StoryTone[];
  }) => void;
}) {
  const titleId = useId();
  const [source, setSource] = useState<"saved" | "custom">(
    favoriteAuthors.length > 0 ? "saved" : "custom",
  );
  const [customAuthors, setCustomAuthors] = useState<string[]>([]);
  const [genre, setGenre] = useState<StoryGenre | null>(null);
  const [tones, setTones] = useState<StoryTone[]>([]);
  const referenceAuthors = source === "saved" ? favoriteAuthors : customAuthors;
  const authorsReady = source === "saved" || customAuthors.length > 0;
  const canConfirm = authorsReady && genre !== null && tones.length > 0;

  function toggleTone(tone: StoryTone) {
    setTones((current) => {
      if (current.includes(tone)) return current.filter((item) => item !== tone);
      if (current.length >= MAX_BRIEFING_TONES) return current;
      return [...current, tone];
    });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[min(90vh,44rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Sapo, auxiliar de escrita
        </p>
        <h2
          id={titleId}
          className="mt-2 text-2xl font-medium tracking-tight text-ink"
        >
          O que o Sapo faz
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          O Sapo lê os cartões e as ligações deste capítulo — personagem, cena
          e cenário — junto com as suas predileções literárias, o gênero e os
          tons escolhidos. A partir disso, sugere tom, ritmo e ao menos duas
          continuações, e preenche essas notas no capítulo em Estrutura. As
          notas não entram na contagem de palavras.
        </p>

        <fieldset className="mt-5 flex flex-col gap-3">
          <legend className="text-sm font-medium text-ink">
            Autores de referência
          </legend>
          <p className="text-sm leading-relaxed text-ink/65">
            O estilo desses autores entra no briefing. A lista nova vale só
            para este pedido.
          </p>
          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-2xl border border-white/50 bg-white/50 px-3 py-3 text-sm text-ink",
              favoriteAuthors.length === 0 && "cursor-not-allowed opacity-60",
            )}
          >
            <input
              type="radio"
              name="briefing-authors"
              checked={source === "saved"}
              disabled={favoriteAuthors.length === 0}
              onChange={() => setSource("saved")}
              className="mt-0.5 size-4 accent-ink"
            />
            <span>
              <span className="block font-medium">Usar minha cabeceira</span>
              <span className="mt-1 block text-ink/60">
                {favoriteAuthors.length > 0
                  ? favoriteAuthors.join(", ")
                  : "Nenhum autor salvo no perfil."}
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/50 bg-white/50 px-3 py-3 text-sm text-ink">
            <input
              type="radio"
              name="briefing-authors"
              checked={source === "custom"}
              onChange={() => setSource("custom")}
              className="mt-0.5 size-4 accent-ink"
            />
            <span>
              <span className="block font-medium">Criar uma lista nova</span>
              <span className="mt-1 block text-ink/60">
                Outros autores, só para este briefing.
              </span>
            </span>
          </label>
          {source === "custom" ? (
            <AuthorSearch
              authors={customAuthors}
              onAuthorsChange={setCustomAuthors}
              customDetail="Incluir neste briefing"
            />
          ) : null}
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-medium text-ink">Gênero</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {STORY_GENRES.map((option) => {
              const selected = genre === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setGenre(option)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm transition",
                    selected
                      ? "border-ink bg-ink text-paper"
                      : "border-white/60 bg-white/60 text-ink hover:bg-white",
                  )}
                >
                  {STORY_GENRE_LABELS[option]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-medium text-ink">Tons</legend>
          <p className="mt-1 text-sm leading-relaxed text-ink/65">
            Combine até {MAX_BRIEFING_TONES} tons neste pedido.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {STORY_TONES.map((option) => {
              const selected = tones.includes(option);
              const blocked = !selected && tones.length >= MAX_BRIEFING_TONES;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  disabled={blocked}
                  onClick={() => toggleTone(option)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40",
                    selected
                      ? "border-ink bg-ink text-paper"
                      : "border-white/60 bg-white/60 text-ink hover:bg-white",
                  )}
                >
                  {STORY_TONE_LABELS[option]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
          >
            Fechar
          </button>
          <button
            type="button"
            disabled={!canConfirm || !genre}
            onClick={() => {
              if (!genre) return;
              onConfirm({ referenceAuthors, genre, tones });
            }}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-40"
          >
            <SapoMark onDark className="size-5" />
            Pedir briefing
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

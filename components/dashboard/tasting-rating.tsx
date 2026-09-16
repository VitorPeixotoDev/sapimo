"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import {
  RostinhoAnimado,
  RostinhoEstatico,
} from "@/components/dashboard/tasting-rating-face";
import {
  estadoPorValor,
  isTastingRatingScore,
  type TastingRatingScore,
} from "@/lib/tasting/rating";
import { saveTastingRating } from "@/src/actions/tasting";
import { cn } from "@/lib/utils";

export function TastingRating({
  chapterId,
  title,
  authorName,
  initialScore,
  compact = false,
}: {
  chapterId: string;
  title: string;
  authorName?: string;
  initialScore: TastingRatingScore | null;
  compact?: boolean;
}) {
  const [sliderValue, setSliderValue] = useState<TastingRatingScore>(
    initialScore ?? 1,
  );
  const [enviado, setEnviado] = useState(initialScore != null);
  const [erroEnvio, setErroEnvio] = useState<string>();
  const [pending, startTransition] = useTransition();
  const estadoAtual = estadoPorValor(sliderValue);

  useEffect(() => {
    setSliderValue(initialScore ?? 1);
    setEnviado(initialScore != null);
  }, [chapterId, initialScore]);

  function enviar() {
    if (pending) return;
    setErroEnvio(undefined);
    startTransition(async () => {
      const result = await saveTastingRating(chapterId, sliderValue);
      if (!result.ok) {
        setErroEnvio(result.error ?? "Não foi possível enviar a avaliação.");
        return;
      }
      setEnviado(true);
    });
  }

  return (
    <section
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      className={cn(
        "select-none overflow-hidden rounded-3xl transition-[background-color,color] duration-500",
        compact ? "mt-10" : "mt-12",
      )}
      style={{
        backgroundColor: estadoAtual.background,
        color: estadoAtual.faceColor,
      }}
      aria-label={`Avaliar leitura de ${title}`}
    >
      {enviado ? (
        <div className="flex flex-col items-center px-6 py-8 text-center">
          <RostinhoEstatico estado={sliderValue} />
          <h2 className="mt-6 text-xl font-medium tracking-tight">
            Obrigado pelo seu feedback
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed opacity-80">
            {estadoAtual.subtext}
          </p>
          <button
            type="button"
            onClick={() => setEnviado(false)}
            className="mt-6 text-sm font-medium underline-offset-4 hover:underline opacity-80"
          >
            Alterar avaliação
          </button>
        </div>
      ) : (
        <div className="flex flex-col px-6 pt-6 pb-5">
          <p className="text-center text-[11px] font-medium tracking-[0.18em] uppercase opacity-70">
            Avaliação
          </p>
          <h2 className="mt-3 text-center text-[17px] leading-snug font-medium tracking-tight">
            Como foi sua leitura de{" "}
            <span className="italic">{title}</span>
            {authorName ? (
              <>
                {" "}
                de <span className="italic">{authorName}</span>
              </>
            ) : null}
            ?
          </h2>

          <div className="relative mt-8 mb-2 flex flex-col items-center">
            <RostinhoAnimado estado={sliderValue} />
            <p
              key={estadoAtual.label}
              className="pointer-events-none mt-3 text-4xl font-semibold tracking-tighter opacity-20"
            >
              {estadoAtual.label}
            </p>
          </div>

          <div className="mt-4 space-y-2 px-1">
            <input
              type="range"
              min={0}
              max={2}
              step={1}
              value={sliderValue}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (isTastingRatingScore(next)) setSliderValue(next);
              }}
              aria-label="Nível de satisfação"
              className="tasting-rating-slider h-1 w-full cursor-pointer appearance-none rounded-full bg-current/20"
            />
            <div className="flex justify-between px-0.5 text-[11px] font-medium opacity-70">
              <span>Ruim</span>
              <span>Regular</span>
              <span>Ótimo</span>
            </div>
          </div>

          {erroEnvio ? (
            <p className="mt-4 rounded-2xl bg-ink/8 px-3 py-2 text-center text-sm text-ink" role="alert">
              {erroEnvio}
            </p>
          ) : null}

          <button
            type="button"
            onClick={enviar}
            disabled={pending}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <>
                <span>Enviar</span>
                <ArrowRight className="size-4" strokeWidth={1.7} />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}

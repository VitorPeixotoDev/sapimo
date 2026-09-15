"use client";

import {
  useActionState,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { BookOpen, Loader2, PenLine } from "lucide-react";
import {
  completeOnboarding,
  type OnboardingState,
} from "@/src/actions/onboarding";
import { AuthorSearch } from "@/components/onboarding/author-search";
import {
  GENRE_OPTIONS,
  MAX_AUTHORS,
  MIN_AUTHORS,
  MIN_GENRES,
  PROSE_OPTIONS,
  ROLE_OPTIONS,
  STEP_COUNT,
} from "@/lib/onboarding/options";
import { cn } from "@/lib/utils";

const initialState: OnboardingState = {};

const ROLE_ICONS = {
  reader: BookOpen,
  author: PenLine,
} as const;

export function OnboardingForm({ firstName }: { firstName?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [primaryRole, setPrimaryRole] = useState("");
  const [proseStyle, setProseStyle] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [authors, setAuthors] = useState<string[]>([]);
  const [stepError, setStepError] = useState<string>();
  const [state, formAction, pending] = useActionState(
    completeOnboarding,
    initialState,
  );

  const isLastStep = step === STEP_COUNT - 1;
  const error = stepError ?? state.error;

  function goBack() {
    setStepError(undefined);
    setStep((current) => Math.max(0, current - 1));
  }

  function goNext() {
    if (step === 0 && !primaryRole) {
      setStepError("Escolha como você quer usar a Sapimo.");
      return;
    }

    if (step === 1 && genres.length < MIN_GENRES) {
      setStepError("Selecione pelo menos 3 opções.");
      return;
    }

    if (step === 2 && !proseStyle) {
      setStepError("Escolha o ritmo de leitura que mais combina com você.");
      return;
    }

    setStepError(undefined);
    setStep((current) => Math.min(STEP_COUNT - 1, current + 1));
  }

  function hasValidAuthors() {
    return authors.length >= MIN_AUTHORS && authors.length <= MAX_AUTHORS;
  }

  function finishOnboarding() {
    if (!hasValidAuthors()) {
      setStepError("Selecione pelo menos 1 autor, no máximo 5.");
      return;
    }

    formRef.current?.requestSubmit();
  }

  function onPrimaryAction() {
    if (isLastStep) {
      finishOnboarding();
      return;
    }

    goNext();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (!isLastStep || !hasValidAuthors()) {
      event.preventDefault();
      if (isLastStep) {
        setStepError("Selecione pelo menos 1 autor, no máximo 5.");
        return;
      }
      goNext();
    }
  }

  function onAuthorsChange(next: string[]) {
    setStepError(undefined);
    setAuthors(next);
  }

  function toggleGenre(label: string) {
    setStepError(undefined);
    setGenres((current) =>
      current.includes(label)
        ? current.filter((item) => item !== label)
        : [...current, label],
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      className="flex flex-1 flex-col"
    >
      <ProgressDots current={step} />
      <button type="submit" hidden tabIndex={-1} aria-hidden="true" />

      <input type="hidden" name="primaryRole" value={primaryRole} />
      <input type="hidden" name="proseStyle" value={proseStyle} />
      {genres.map((genre) => (
        <input key={genre} type="hidden" name="favoriteGenres" value={genre} />
      ))}
      {authors.map((author) => (
        <input
          key={author}
          type="hidden"
          name="favoriteAuthors"
          value={author}
        />
      ))}

      <div key={step} className="flex flex-1 flex-col pt-7">
        {step === 0 ? (
          <StepFrame
            kicker={firstName ? `Olá, ${firstName}` : "Bem-vindo"}
            title="Como você quer usar a Sapimo hoje?"
            subtitle="O ambiente se adapta ao seu jeito de ler — e de escrever, se for o caso."
          >
            <div role="radiogroup" aria-label="Perfil de uso" className="grid gap-3 md:grid-cols-2">
              {ROLE_OPTIONS.map((option) => {
                const selected = primaryRole === option.value;
                const Icon = ROLE_ICONS[option.value];

                return (
                  <label
                    key={option.value}
                    className={cn(
                      "flex cursor-pointer flex-col rounded-3xl border p-5 shadow-sm shadow-black/5 backdrop-blur-md transition",
                      selected
                        ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                        : "border-white/50 bg-white/50 hover:bg-white/70",
                    )}
                  >
                    <input
                      type="radio"
                      name="primaryRoleChoice"
                      value={option.value}
                      checked={selected}
                      onChange={() => {
                        setPrimaryRole(option.value);
                        setStepError(undefined);
                      }}
                      className="sr-only"
                    />
                    <Icon
                      className="pointer-events-none size-6 text-ink/70"
                      strokeWidth={1.4}
                    />
                    <span className="mt-4 text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                      {option.kicker}
                    </span>
                    <span className="mt-1.5 text-lg font-medium tracking-tight text-ink">
                      {option.title}
                    </span>
                    <span className="mt-2 text-sm leading-relaxed text-ink/70">
                      {option.description}
                    </span>
                    <span className="mt-5">
                      <span
                        className={cn(
                          "block h-1 w-10 rounded-full transition-colors",
                          selected ? "bg-ink" : "bg-ink/20",
                        )}
                      />
                    </span>
                  </label>
                );
              })}
            </div>
          </StepFrame>
        ) : null}

        {step === 1 ? (
          <StepFrame
            kicker="Gêneros"
            title="O que faz você esquecer de olhar a hora enquanto lê?"
            subtitle="Selecione pelo menos 3 opções."
          >
            <div className="flex flex-wrap gap-2.5">
              {GENRE_OPTIONS.map((genre) => {
                const selected = genres.includes(genre.label);

                return (
                  <button
                    key={genre.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGenre(genre.label)}
                    className={cn(
                      "inline-flex max-w-full items-center gap-2 rounded-full border px-4 py-2.5 text-left text-sm shadow-sm shadow-black/5 backdrop-blur-md transition",
                      selected
                        ? "border-ink/20 bg-ink text-paper"
                        : "border-white/50 bg-white/50 text-ink hover:bg-white/70",
                    )}
                  >
                    <span aria-hidden>{genre.emoji}</span>
                    <span className="min-w-0">
                      <span className="block leading-tight">{genre.label}</span>
                      {"hint" in genre && genre.hint ? (
                        <span
                          className={cn(
                            "block text-[11px] leading-tight",
                            selected ? "text-paper/70" : "text-ink/50",
                          )}
                        >
                          {genre.hint}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </StepFrame>
        ) : null}

        {step === 2 ? (
          <StepFrame
            kicker="Ritmo"
            title="Qual tipo de leitura combina mais com o seu ritmo?"
            subtitle="Isso ajuda a Sapimo a não misturar prosa densa com histórias genéricas."
          >
            <div role="radiogroup" aria-label="Estilo de prosa" className="grid gap-3">
              {PROSE_OPTIONS.map((option) => {
                const selected = proseStyle === option.value;

                return (
                  <label
                    key={option.value}
                    className={cn(
                      "flex cursor-pointer gap-4 rounded-3xl border px-5 py-4 shadow-sm shadow-black/5 backdrop-blur-md transition",
                      selected
                        ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                        : "border-white/50 bg-white/50 hover:bg-white/70",
                    )}
                  >
                    <input
                      type="radio"
                      name="proseStyleChoice"
                      value={option.value}
                      checked={selected}
                      onChange={() => {
                        setProseStyle(option.value);
                        setStepError(undefined);
                      }}
                      className="sr-only"
                    />
                    <span className="text-xl leading-none" aria-hidden>
                      {option.emoji}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-base font-medium tracking-tight text-ink">
                        {option.title}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-ink/70">
                        {option.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </StepFrame>
        ) : null}

        {step === 3 ? (
          <StepFrame
            kicker="Cabeceira"
            title="Quem são os seus autores de cabeceira?"
            subtitle="Selecione pelo menos 1 autor, no máximo 5. Isso calibra sua linha do tempo."
          >
            <AuthorSearch authors={authors} onAuthorsChange={onAuthorsChange} />
          </StepFrame>
        ) : null}
      </div>

      {error ? (
        <p className="mt-4 text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-auto flex items-center gap-3 pt-6">
        {step > 0 ? (
          <button
            type="button"
            onClick={goBack}
            disabled={pending}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
          >
            Voltar
          </button>
        ) : null}

        <button
          type="button"
          onClick={onPrimaryAction}
          disabled={pending}
          className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
        >
          {pending ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" />
              Salvando…
            </span>
          ) : isLastStep ? (
            "Finalizar e Abrir Meu Feed"
          ) : (
            "Prosseguir"
          )}
        </button>
      </div>
    </form>
  );
}

function ProgressDots({ current }: { current: number }) {
  return (
    <div
      className="flex items-center justify-center gap-2"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={STEP_COUNT}
      aria-valuenow={current + 1}
      aria-label={`Etapa ${current + 1} de ${STEP_COUNT}`}
    >
      {Array.from({ length: STEP_COUNT }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1.5 rounded-full transition-all duration-300",
            index === current
              ? "w-6 bg-ink"
              : index < current
                ? "w-1.5 bg-ink/60"
                : "w-1.5 bg-ink/25",
          )}
        />
      ))}
    </div>
  );
}

function StepFrame({
  kicker,
  title,
  subtitle,
  children,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        {kicker}
      </p>
      <h1 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
        {title}
      </h1>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
        {subtitle}
      </p>
      <div className="mt-8 flex-1">{children}</div>
    </div>
  );
}

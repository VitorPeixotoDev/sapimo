"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { AuthorMark } from "@/components/dashboard/profile-link";
import {
  type TastingPublishInput,
  type TastingRelease,
  tastingReleaseShapeIssue,
} from "@/lib/tasting/audience";
import {
  MAX_TASTING_BETA_READERS,
  MAX_TASTING_SYNOPSIS_CHARS,
  MAX_TASTING_WORDS,
} from "@/lib/tasting/constants";
import { tastingSynopsisIssue } from "@/lib/tasting/synopsis";
import { listTastingBetaReaders } from "@/src/actions/tasting";
import { cn } from "@/lib/utils";

type BetaReaderOption = {
  userId: string;
  name: string;
  image: string | null;
  author: boolean;
};

export function TastingContextDialog({
  blockedMessage,
  error,
  wordCount,
  releaseLock,
  onConfirm,
  onClose,
}: {
  blockedMessage?: string;
  error?: string;
  wordCount?: number;
  releaseLock?: "beta";
  onConfirm: (input: TastingPublishInput) => Promise<{ ok: boolean; error?: string } | void>;
  onClose: () => void;
}) {
  const titleId = useId();
  const fieldId = useId();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [localError, setLocalError] = useState<string>();
  const [readers, setReaders] = useState<BetaReaderOption[] | null>(null);
  const [audience, setAudience] = useState<"public" | "beta">(
    releaseLock === "beta" ? "beta" : "public",
  );
  const [pick, setPick] = useState<"all" | "manual">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmingBlank, setConfirmingBlank] = useState(false);
  const length = text.trim().length;
  const issue = blockedMessage ? null : tastingSynopsisIssue(text);
  const shownError = localError || error;
  const betaReaders = readers ?? [];
  const tooManyForAll = betaReaders.length > MAX_TASTING_BETA_READERS;
  const chosenIds =
    audience === "public"
      ? []
      : pick === "all"
        ? betaReaders.map((reader) => reader.userId)
        : [...selected];
  const release: TastingRelease =
    audience === "public"
      ? { audience: "public" }
      : { audience: "beta", readerIds: chosenIds };
  const publicWordIssue =
    !blockedMessage &&
    audience === "public" &&
    wordCount !== undefined &&
    wordCount > MAX_TASTING_WORDS
      ? `No público, o limite é ${MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras. Este texto tem ${wordCount.toLocaleString("pt-BR")}. Para leitores beta, ele pode ir inteiro.`
      : null;
  const releaseIssue =
    blockedMessage || readers === null || audience === "public"
      ? null
      : tastingReleaseShapeIssue(release);
  const audienceNote =
    readers === null
      ? "Carregando leitores beta…"
      : betaReaders.length === 0
        ? "Você ainda não tem leitores beta confirmados."
        : tooManyForAll && pick === "all"
          ? `Você tem ${betaReaders.length} leitores beta. Cada texto aceita no máximo ${MAX_TASTING_BETA_READERS}. Escolha manualmente.`
          : null;

  useEffect(() => {
    let cancelled = false;
    void listTastingBetaReaders().then((next) => {
      if (!cancelled) setReaders(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function toggleReader(userId: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(userId)) next.delete(userId);
      else if (next.size < MAX_TASTING_BETA_READERS) next.add(userId);
      return next;
    });
    setLocalError(undefined);
  }

  async function confirm() {
    if (
      pending ||
      blockedMessage ||
      issue ||
      releaseIssue ||
      publicWordIssue ||
      (audience === "beta" && audienceNote)
    ) {
      return;
    }
    if (!text.trim()) {
      setConfirmingBlank(true);
      return;
    }
    await publish();
  }

  async function publish() {
    if (pending || blockedMessage) return;
    setPending(true);
    setLocalError(undefined);
    try {
      const result = await onConfirm({ synopsis: text.trim(), release });
      if (result && result.ok === false) {
        setLocalError(result.error ?? "Não foi possível disponibilizar o texto.");
      }
    } finally {
      setPending(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[min(40rem,calc(100vh-2rem))] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/50 bg-white/90 p-6 shadow-xl shadow-black/10 backdrop-blur-lg"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Degustação
        </p>
        <h2 id={titleId} className="mt-2 text-xl font-medium tracking-tight text-ink">
          {confirmingBlank ? "Disponibilizar sem sinopse?" : "Contextualização"}
        </h2>
        {confirmingBlank ? (
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            Os leitores não verão uma sinopse. No lugar dela, a capa mostra a data e a hora em que o texto foi posto em degustação.
          </p>
        ) : (
        <p className="mt-2 text-sm leading-relaxed text-ink/70">
          Esta contextualização será exibida ao leitor como sinopse, no botão da capa da miniatura. O texto é opcional.
        </p>
        )}
        {confirmingBlank || blockedMessage ? (
          blockedMessage ? (
            <p className="mt-4 text-sm leading-relaxed text-amber-800">{blockedMessage}</p>
          ) : null
        ) : (
          <>
            <label className="mt-4 block" htmlFor={fieldId}>
              <span className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                Texto para o leitor
              </span>
              <textarea
                id={fieldId}
                value={text}
                maxLength={MAX_TASTING_SYNOPSIS_CHARS}
                rows={5}
                onChange={(event) => {
                  setText(event.target.value);
                  setConfirmingBlank(false);
                  setLocalError(undefined);
                }}
                className="mt-2 w-full resize-none rounded-2xl border border-white/50 bg-white/80 px-3 py-3 text-sm leading-relaxed text-ink outline-none"
              />
              <span className="mt-2 flex items-center justify-between gap-3 text-[11px] text-ink/50">
                <span>Opcional, até {MAX_TASTING_SYNOPSIS_CHARS} caracteres.</span>
                <span className="tabular-nums">
                  {length}/{MAX_TASTING_SYNOPSIS_CHARS}
                </span>
              </span>
            </label>

            {releaseLock === "beta" ? (
              <p className="mt-5 text-sm leading-relaxed text-ink/70">
                Este texto fica só para os leitores beta que você escolher. Não há limite de palavras.
              </p>
            ) : (
            <fieldset className="mt-5">
              <legend className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                Quem pode ler
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <ChoiceButton
                  pressed={audience === "public"}
                  onClick={() => {
                    setAudience("public");
                    setLocalError(undefined);
                  }}
                >
                  Público
                </ChoiceButton>
                <ChoiceButton
                  pressed={audience === "beta"}
                  onClick={() => {
                    setAudience("beta");
                    setLocalError(undefined);
                  }}
                >
                  Leitores beta
                </ChoiceButton>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink/65">
                {audience === "public"
                  ? "O texto fica na biblioteca, aberto para qualquer pessoa da Sapimo, até 5.000 palavras."
                  : `Só os leitores beta que você escolher veem este texto. Não há limite de palavras. No máximo ${MAX_TASTING_BETA_READERS} leitores por texto.`}
              </p>
            </fieldset>
            )}
            {publicWordIssue ? (
              <p className="mt-3 text-sm leading-relaxed text-amber-800">{publicWordIssue}</p>
            ) : null}

            {audience === "beta" ? (
              <div className="mt-4">
                <div className="grid grid-cols-2 gap-1.5">
                  <ChoiceButton
                    pressed={pick === "all"}
                    disabled={tooManyForAll || betaReaders.length === 0}
                    onClick={() => {
                      setPick("all");
                      setLocalError(undefined);
                    }}
                  >
                    Todos
                  </ChoiceButton>
                  <ChoiceButton
                    pressed={pick === "manual"}
                    disabled={betaReaders.length === 0}
                    onClick={() => {
                      setPick("manual");
                      setLocalError(undefined);
                    }}
                  >
                    Escolher
                  </ChoiceButton>
                </div>
                {audienceNote ? (
                  <p className="mt-2 text-sm leading-relaxed text-amber-800">{audienceNote}</p>
                ) : null}
                {pick === "manual" && betaReaders.length > 0 ? (
                  <>
                    <p className="mt-3 text-[11px] text-ink/50 tabular-nums">
                      {selected.size}/{MAX_TASTING_BETA_READERS}
                    </p>
                    <ul className="mt-2 flex max-h-48 flex-col gap-1 overflow-y-auto">
                      {betaReaders.map((reader) => {
                        const checked = selected.has(reader.userId);
                        const blocked = !checked && selected.size >= MAX_TASTING_BETA_READERS;
                        return (
                          <li key={reader.userId}>
                            <label
                              className={cn(
                                "flex items-center gap-3 rounded-2xl px-2 py-2 text-sm text-ink",
                                blocked ? "opacity-45" : "hover:bg-white/70",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={blocked}
                                onChange={() => toggleReader(reader.userId)}
                                className="size-4 accent-ink"
                              />
                              <span className="min-w-0 flex-1 truncate">{reader.name}</span>
                              {reader.author ? <AuthorMark userId={reader.userId} /> : null}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : null}
              </div>
            ) : null}
          </>
        )}
        {shownError ? <p className="mt-3 text-sm text-rose-700">{shownError}</p> : null}
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (confirmingBlank) {
                setConfirmingBlank(false);
                return;
              }
              onClose();
            }}
            disabled={pending}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
          >
            Voltar
          </button>
          {blockedMessage ? null : (
            <button
              type="button"
              onClick={() => void (confirmingBlank ? publish() : confirm())}
              disabled={
                pending ||
                Boolean(issue) ||
                Boolean(releaseIssue) ||
                Boolean(publicWordIssue) ||
                (audience === "beta" && Boolean(audienceNote))
              }
              className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
            >
              {pending
                ? "Disponibilizando…"
                : confirmingBlank
                  ? "Disponibilizar sem sinopse"
                  : "Disponibilizar"}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ChoiceButton({
  pressed,
  disabled,
  onClick,
  children,
}: {
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 items-center justify-center rounded-2xl px-3 text-sm font-medium transition disabled:opacity-45",
        pressed
          ? "bg-ink text-paper"
          : "border border-white/50 bg-white/60 text-ink/70 hover:bg-white/80",
      )}
    >
      {children}
    </button>
  );
}

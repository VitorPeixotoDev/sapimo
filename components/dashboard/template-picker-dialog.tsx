"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Clapperboard,
  Feather,
  FolderPlus,
  GraduationCap,
  ListTree,
  Loader2,
  PenLine,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { useHandheldOperatingSystem } from "@/lib/device/handheld-os";
import { PROJECT_TEMPLATES } from "@/lib/manuscript";
import type { ManuscriptLayout } from "@/lib/manuscript";
import { cn } from "@/lib/utils";

const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  romance_3_acts: BookOpen,
  short_story: Feather,
  beat_sheet: Clapperboard,
  academic_imrad: GraduationCap,
};

const TEMPLATE_KICKERS: Record<string, string> = {
  romance_3_acts: "Romance",
  short_story: "Conto",
  beat_sheet: "Roteiro",
  academic_imrad: "Acadêmico",
};

export type OriginalStartMode = "write" | "plot";
export type OriginalWriteLayout = ManuscriptLayout;

const START_OPTIONS: {
  id: OriginalStartMode;
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    id: "write",
    title: "Começar a escrever",
    description:
      "Abra o editor agora. Em seguida você escolhe se quer a estrutura do modelo ou seções livres.",
    icon: PenLine,
  },
  {
    id: "plot",
    title: "Criar a trama",
    description:
      "Mapeie personagens, cenas e cenários num quadro antes de escrever.",
    icon: Waypoints,
  },
];

const WRITE_LAYOUT_OPTIONS: {
  id: OriginalWriteLayout;
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    id: "prestructured",
    title: "Pré-estruturado",
    description:
      "O índice já chega montado com atos e capítulos do modelo escolhido.",
    icon: ListTree,
  },
  {
    id: "free",
    title: "Livre",
    description:
      "Você cria seções, pode rotular um ato e nomeia cada arquivo como um capítulo.",
    icon: FolderPlus,
  },
];

type PickerStep = "template" | "start" | "layout";

export function TemplatePickerDialog({
  pendingId,
  pendingMode,
  pendingLayout,
  error,
  onCancel,
  onSelect,
}: {
  pendingId: string | null;
  pendingMode?: OriginalStartMode | null;
  pendingLayout?: OriginalWriteLayout | null;
  error?: string;
  onCancel: () => void;
  onSelect: (
    templateId: string,
    mode: OriginalStartMode,
    layout?: OriginalWriteLayout,
  ) => void;
}) {
  const titleId = useId();
  const pending = pendingId !== null;
  const handheld = useHandheldOperatingSystem();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [step, setStep] = useState<PickerStep>("template");

  const selectedTemplate = PROJECT_TEMPLATES.find(
    (template) => template.template_id === selectedId,
  );

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || pending) return;
      if (step === "layout") {
        setStep("start");
        return;
      }
      if (step === "start") {
        setStep("template");
        return;
      }
      onCancel();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, pending, step]);

  function goBack() {
    if (pending) return;
    if (step === "layout") {
      setStep("start");
      return;
    }
    if (step === "start") {
      setStep("template");
      return;
    }
    onCancel();
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex min-h-dvh flex-col overflow-y-auto bg-linear-to-br from-paper via-paper to-ink/20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 left-[16%] size-80 rounded-full bg-ink/10 blur-3xl" />
        <div className="absolute -bottom-20 right-[10%] size-96 rounded-full bg-white/70 blur-3xl" />
        <div className="absolute top-1/3 right-1/3 size-64 rounded-full bg-ink/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-6 py-8 sm:px-10 sm:py-12">
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Originais
        </p>
        {handheld ? (
          <p className="mt-4 max-w-xl rounded-2xl border border-white/50 bg-white/60 px-4 py-3 text-sm leading-relaxed text-ink/70">
            No celular e no tablet, a escrita abre num editor simples. A trama
            e o escritório completo ficam no computador, mesmo com a tela
            deitada.
          </p>
        ) : null}

        {step === "template" ? (
          <>
            <h2
              id={titleId}
              className="mt-3 max-w-2xl text-3xl font-medium tracking-tight text-ink sm:text-4xl"
            >
              Que tipo de texto você vai escrever?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65 sm:text-base">
              A escolha define o gênero do original. Depois você decide como
              começar.
            </p>

            <div
              role="radiogroup"
              aria-label="Tipo de texto"
              className="mt-10 grid flex-1 gap-4 sm:grid-cols-2"
            >
              {PROJECT_TEMPLATES.map((template) => {
                const selected = selectedId === template.template_id;
                const Icon = TEMPLATE_ICONS[template.template_id] ?? BookOpen;

                return (
                  <button
                    key={template.template_id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={pending}
                    onClick={() => {
                      setSelectedId(template.template_id);
                      setStep("start");
                    }}
                    className={cn(
                      "flex min-h-44 cursor-pointer flex-col rounded-3xl border p-6 text-left shadow-sm shadow-black/5 backdrop-blur-md transition",
                      selected
                        ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                        : "border-white/50 bg-white/50 hover:bg-white/70",
                    )}
                  >
                    <Icon
                      className="pointer-events-none size-6 text-ink/70"
                      strokeWidth={1.4}
                    />
                    <span className="mt-4 text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                      {TEMPLATE_KICKERS[template.template_id] ?? "Texto"}
                    </span>
                    <span className="mt-1.5 text-xl font-medium tracking-tight text-ink">
                      {template.name}
                    </span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">
                      {template.description}
                    </span>
                    <span className="mt-5 block h-1 w-10 rounded-full bg-ink/20" />
                  </button>
                );
              })}
            </div>
          </>
        ) : step === "start" ? (
          <>
            <h2
              id={titleId}
              className="mt-3 max-w-2xl text-3xl font-medium tracking-tight text-ink sm:text-4xl"
            >
              Como você quer começar?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65 sm:text-base">
              {handheld
                ? selectedTemplate
                  ? `Você escolheu “${selectedTemplate.name}”. A trama fica no computador — comece a escrever no editor simples.`
                  : "A trama fica no computador. Comece a escrever no editor simples."
                : selectedTemplate
                  ? `Você escolheu “${selectedTemplate.name}”. Escreva agora ou monte a trama antes.`
                  : "Escreva agora ou monte a trama antes."}
            </p>

            <div
              role="radiogroup"
              aria-label="Como começar"
              className="mt-10 grid flex-1 gap-4 sm:grid-cols-2"
            >
              {START_OPTIONS.map((option) => {
                const creating =
                  pending &&
                  pendingId === selectedId &&
                  pendingMode === option.id &&
                  option.id === "plot";
                const plotLocked = handheld && option.id === "plot";
                const Icon = option.icon;

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={creating}
                    aria-disabled={plotLocked || undefined}
                    disabled={pending || !selectedId || plotLocked}
                    onClick={() => {
                      if (!selectedId || plotLocked) return;
                      if (option.id === "write") {
                        setStep("layout");
                        return;
                      }
                      onSelect(selectedId, option.id);
                    }}
                    className={cn(
                      "flex min-h-44 cursor-pointer flex-col rounded-3xl border p-6 text-left shadow-sm shadow-black/5 backdrop-blur-md transition",
                      creating
                        ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                        : "border-white/50 bg-white/50 hover:bg-white/70",
                      pending && !creating && "opacity-50",
                      plotLocked && "cursor-not-allowed opacity-60 hover:bg-white/50",
                    )}
                  >
                    <Icon
                      className="pointer-events-none size-6 text-ink/70"
                      strokeWidth={1.4}
                    />
                    <span className="mt-4 text-xl font-medium tracking-tight text-ink">
                      {option.title}
                    </span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">
                      {option.description}
                    </span>
                    {plotLocked ? (
                      <span className="mt-3 text-sm leading-relaxed text-ink/55">
                        Desabilitado no celular e no tablet. Monte a trama no
                        computador.
                      </span>
                    ) : null}
                    <span className="mt-5 flex items-center gap-2">
                      <span
                        className={cn(
                          "block h-1 w-10 rounded-full transition-colors",
                          creating ? "bg-ink" : "bg-ink/20",
                        )}
                      />
                      {creating ? (
                        <Loader2 className="size-3.5 animate-spin text-ink/50" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <h2
              id={titleId}
              className="mt-3 max-w-2xl text-3xl font-medium tracking-tight text-ink sm:text-4xl"
            >
              Como você quer escrever?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65 sm:text-base">
              {selectedTemplate
                ? `Em “${selectedTemplate.name}”, use a estrutura pronta ou crie seções à sua maneira.`
                : "Use a estrutura pronta ou crie seções à sua maneira."}
            </p>

            <div
              role="radiogroup"
              aria-label="Estrutura da escrita"
              className="mt-10 grid flex-1 gap-4 sm:grid-cols-2"
            >
              {WRITE_LAYOUT_OPTIONS.map((option) => {
                const creating =
                  pending &&
                  pendingId === selectedId &&
                  pendingMode === "write" &&
                  pendingLayout === option.id;
                const Icon = option.icon;

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={creating}
                    disabled={pending || !selectedId}
                    onClick={() => {
                      if (!selectedId) return;
                      onSelect(selectedId, "write", option.id);
                    }}
                    className={cn(
                      "flex min-h-44 cursor-pointer flex-col rounded-3xl border p-6 text-left shadow-sm shadow-black/5 backdrop-blur-md transition",
                      creating
                        ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                        : "border-white/50 bg-white/50 hover:bg-white/70",
                      pending && !creating && "opacity-50",
                    )}
                  >
                    <Icon
                      className="pointer-events-none size-6 text-ink/70"
                      strokeWidth={1.4}
                    />
                    <span className="mt-4 text-xl font-medium tracking-tight text-ink">
                      {option.title}
                    </span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">
                      {option.description}
                    </span>
                    <span className="mt-5 flex items-center gap-2">
                      <span
                        className={cn(
                          "block h-1 w-10 rounded-full transition-colors",
                          creating ? "bg-ink" : "bg-ink/20",
                        )}
                      />
                      {creating ? (
                        <Loader2 className="size-3.5 animate-spin text-ink/50" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {error ? (
          <p className="mt-6 text-sm text-rose-600" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-10 flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            disabled={pending}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
          >
            {step === "template" ? "Cancelar" : "Voltar"}
          </button>
          {step !== "template" ? (
            <button
              type="button"
              onClick={onCancel}
              disabled={pending}
              className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
            >
              Cancelar
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}

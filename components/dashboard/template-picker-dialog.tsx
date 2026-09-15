"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Clapperboard,
  Feather,
  GraduationCap,
  Loader2,
  PenLine,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { PROJECT_TEMPLATES } from "@/lib/manuscript";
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
      "Abre o editor com a estrutura do modelo já montada no índice.",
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

export function TemplatePickerDialog({
  pendingId,
  pendingMode,
  error,
  onCancel,
  onSelect,
}: {
  pendingId: string | null;
  pendingMode?: OriginalStartMode | null;
  error?: string;
  onCancel: () => void;
  onSelect: (templateId: string, mode: OriginalStartMode) => void;
}) {
  const titleId = useId();
  const pending = pendingId !== null;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [step, setStep] = useState<"template" | "start">("template");

  const selectedTemplate = PROJECT_TEMPLATES.find(
    (template) => template.template_id === selectedId,
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || pending) return;
      if (step === "start") {
        setStep("template");
        return;
      }
      onCancel();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, pending, step]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-2xl rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Originais
        </p>
        {step === "template" ? (
          <>
            <h2
              id={titleId}
              className="mt-2 text-2xl font-medium tracking-tight text-ink"
            >
              Que tipo de texto você vai escrever?
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
              A estrutura escolhida já chega montada no índice do editor.
            </p>

            <div
              role="radiogroup"
              aria-label="Tipo de texto"
              className="mt-6 grid gap-3 sm:grid-cols-2"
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
                      "flex cursor-pointer flex-col rounded-3xl border p-5 text-left shadow-sm shadow-black/5 backdrop-blur-md transition",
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
                    <span className="mt-1.5 text-lg font-medium tracking-tight text-ink">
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
        ) : (
          <>
            <h2
              id={titleId}
              className="mt-2 text-2xl font-medium tracking-tight text-ink"
            >
              Como você quer começar?
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
              {selectedTemplate
                ? `Você escolheu “${selectedTemplate.name}”. Escreva agora ou monte a trama antes.`
                : "Escreva agora ou monte a trama antes."}
            </p>

            <div
              role="radiogroup"
              aria-label="Como começar"
              className="mt-6 grid gap-3 sm:grid-cols-2"
            >
              {START_OPTIONS.map((option) => {
                const creating =
                  pending &&
                  pendingId === selectedId &&
                  pendingMode === option.id;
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
                      onSelect(selectedId, option.id);
                    }}
                    className={cn(
                      "flex cursor-pointer flex-col rounded-3xl border p-5 text-left shadow-sm shadow-black/5 backdrop-blur-md transition",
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
                    <span className="mt-4 text-lg font-medium tracking-tight text-ink">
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
          <p className="mt-4 text-sm text-rose-600" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex items-center gap-3">
          {step === "start" ? (
            <button
              type="button"
              onClick={() => setStep("template")}
              disabled={pending}
              className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
            >
              Voltar
            </button>
          ) : null}
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

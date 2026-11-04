"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clapperboard,
  Feather,
  FolderPlus,
  GraduationCap,
  Loader2,
  Newspaper,
  PenLine,
  Quote,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { useHandheldOperatingSystem } from "@/lib/device/handheld-os";
import {
  SubscriberPaywallLabel,
  useSubscriberAccess,
} from "@/components/subscription/subscriber-access";
import {
  getStyleTemplates,
  TEMPLATE_STYLES,
  type ManuscriptLayout,
} from "@/lib/manuscript";
import { cn } from "@/lib/utils";

const STYLE_ICONS: Record<string, LucideIcon> = {
  romance: BookOpen,
  short_story: Feather,
  screenplay: Clapperboard,
  academic: GraduationCap,
  chronicle: Newspaper,
  poetry: Quote,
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
      "Abra o editor agora. Em seguida você escreve livremente ou parte de uma estrutura pronta.",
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

type PickerStep = "style" | "start" | "structure" | "name";

const TITLE_MAX = 180;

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
    layout: OriginalWriteLayout | undefined,
    title: string,
  ) => void;
}) {
  const titleId = useId();
  const nameId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pending = pendingId !== null;
  const handheld = useHandheldOperatingSystem();
  const { subscriberAuthors, openPaywall } = useSubscriberAccess();
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(null);
  const [startMode, setStartMode] = useState<OriginalStartMode>("write");
  const [step, setStep] = useState<PickerStep>("style");
  const [workTitle, setWorkTitle] = useState("");
  const [chosen, setChosen] = useState<{
    templateId: string;
    mode: OriginalStartMode;
    layout?: OriginalWriteLayout;
  } | null>(null);
  const [formatsOverflow, setFormatsOverflow] = useState(false);
  const [formatsAtEnd, setFormatsAtEnd] = useState(false);

  const selectedStyle = TEMPLATE_STYLES.find(
    (style) => style.id === selectedStyleId,
  );
  const styleTemplates = selectedStyleId
    ? getStyleTemplates(selectedStyleId)
    : [];
  const freeTemplateId = styleTemplates[0]?.template_id ?? null;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node || step !== "style") return;

    const update = () => {
      const overflow = node.scrollHeight - node.clientHeight > 48;
      setFormatsOverflow(overflow);
      setFormatsAtEnd(node.scrollTop + node.clientHeight >= node.scrollHeight - 24);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    node.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", update);
    };
  }, [step]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || pending) return;
      if (step === "name") {
        setStep("structure");
        return;
      }
      if (step === "structure") {
        setStep("start");
        return;
      }
      if (step === "start") {
        setStep("style");
        return;
      }
      onCancel();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, pending, step]);

  function chooseStart(
    templateId: string,
    mode: OriginalStartMode,
    layout?: OriginalWriteLayout,
  ) {
    setChosen({ templateId, mode, layout });
    setStep("name");
  }

  function confirmName() {
    const title = workTitle.trim();
    if (!chosen || title.length < 1 || pending) return;
    onSelect(chosen.templateId, chosen.mode, chosen.layout, title);
  }

  function scrollFormats() {
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollTo({
      top: formatsAtEnd ? 0 : node.scrollHeight,
      behavior: "smooth",
    });
  }

  function goBack() {
    if (pending) return;
    if (step === "name") {
      setStep("structure");
      return;
    }
    if (step === "structure") {
      setStep("start");
      return;
    }
    if (step === "start") {
      setStep("style");
      return;
    }
    onCancel();
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex min-h-dvh flex-col overflow-y-auto bg-paper"
      ref={scrollerRef}
    >
      <div
        className={cn(
          "relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-6 py-8 sm:px-10 sm:py-12",
          step === "style" && formatsOverflow && "max-md:pb-28",
        )}
      >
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

        {step === "style" ? (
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
              {TEMPLATE_STYLES.map((style) => {
                const selected = selectedStyleId === style.id;
                const Icon = STYLE_ICONS[style.id] ?? BookOpen;

                return (
                  <button
                    key={style.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={pending}
                    onClick={() => {
                      setSelectedStyleId(style.id);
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
                    <span className="mt-4 text-xl font-medium tracking-tight text-ink">
                      {style.name}
                    </span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">
                      {style.description}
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
                ? selectedStyle
                  ? `Você escolheu “${selectedStyle.name}”. A trama fica no computador — comece a escrever no editor simples.`
                  : "A trama fica no computador. Comece a escrever no editor simples."
                : selectedStyle
                  ? `Você escolheu “${selectedStyle.name}”. Escreva agora ou monte a trama antes.`
                  : "Escreva agora ou monte a trama antes."}
            </p>

            <div
              role="radiogroup"
              aria-label="Como começar"
              className="mt-10 grid flex-1 gap-4 sm:grid-cols-2"
            >
              {START_OPTIONS.map((option) => {
                const subscriptionLocked = !subscriberAuthors && option.id === "plot";
                const plotLocked = !subscriptionLocked && handheld && option.id === "plot";
                const Icon = option.icon;

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={false}
                    aria-haspopup={subscriptionLocked ? "dialog" : undefined}
                    aria-disabled={plotLocked || undefined}
                    disabled={pending || plotLocked || (!subscriptionLocked && !selectedStyleId)}
                    onClick={() => {
                      if (subscriptionLocked) {
                        openPaywall();
                        return;
                      }
                      if (!selectedStyleId || plotLocked) return;
                      setStartMode(option.id);
                      setStep("structure");
                    }}
                    className={cn(
                      "flex min-h-44 cursor-pointer flex-col rounded-3xl border p-6 text-left shadow-sm shadow-black/5 backdrop-blur-md transition",
                      "border-white/50 bg-white/50 hover:bg-white/70",
                      plotLocked && "cursor-not-allowed opacity-60 hover:bg-white/50",
                    )}
                  >
                    <Icon
                      className="pointer-events-none size-6 text-ink/70"
                      strokeWidth={1.4}
                    />
                    <span className="mt-4 flex flex-wrap items-center gap-2 text-xl font-medium tracking-tight text-ink">
                      {option.title}
                      {subscriptionLocked ? <SubscriberPaywallLabel /> : null}
                    </span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">
                      {option.description}
                    </span>
                    {subscriptionLocked ? (
                      <span className="mt-3 text-sm leading-relaxed text-ink/55">
                        Liberada via pagamento.
                      </span>
                    ) : plotLocked ? (
                      <span className="mt-3 text-sm leading-relaxed text-ink/55">
                        Desabilitado no celular e no tablet. Monte a trama no
                        computador.
                      </span>
                    ) : null}
                    <span className="mt-5 block h-1 w-10 rounded-full bg-ink/20" />
                  </button>
                );
              })}
            </div>
          </>
        ) : step === "structure" ? (
          <>
            <h2
              id={titleId}
              className="mt-3 max-w-2xl text-3xl font-medium tracking-tight text-ink sm:text-4xl"
            >
              {startMode === "plot"
                ? "Qual estrutura guia a trama?"
                : "Como você quer escrever?"}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65 sm:text-base">
              {selectedStyle
                ? startMode === "plot"
                  ? `Em “${selectedStyle.name}”, a trama segue uma estrutura pronta.`
                  : `Em “${selectedStyle.name}”, escreva livremente ou parta de uma estrutura pronta.`
                : "Escreva livremente ou parta de uma estrutura pronta."}
            </p>

            <div
              role="radiogroup"
              aria-label="Estrutura da escrita"
              className="mt-10 flex flex-1 flex-col gap-4"
            >
              {startMode === "write" ? (
                <button
                  type="button"
                  role="radio"
                  aria-checked={
                    pending &&
                    pendingId === freeTemplateId &&
                    pendingLayout === "free"
                  }
                  disabled={pending || !freeTemplateId}
                  onClick={() => {
                    if (!freeTemplateId) return;
                    chooseStart(freeTemplateId, "write", "free");
                  }}
                  className={cn(
                    "flex min-h-40 cursor-pointer flex-col rounded-3xl bg-ink p-6 text-left text-paper shadow-lg shadow-black/10 transition hover:opacity-90 sm:p-8",
                    pending &&
                      !(pendingId === freeTemplateId && pendingLayout === "free") &&
                      "opacity-50",
                  )}
                >
                  <FolderPlus
                    className="pointer-events-none size-6 text-paper/80"
                    strokeWidth={1.4}
                  />
                  <span className="mt-4 text-[11px] font-medium tracking-[0.2em] text-paper/55 uppercase">
                    Sem estrutura prévia
                  </span>
                  <span className="mt-1.5 text-xl font-medium tracking-tight">
                    Escrever livremente
                  </span>
                  <span className="mt-2 max-w-xl text-sm leading-relaxed text-paper/75">
                    Você cria seções, pode rotular um ato e nomeia cada arquivo
                    como um capítulo.
                  </span>
                  <span className="mt-5 flex items-center gap-2">
                    <span className="block h-1 w-10 rounded-full bg-paper/40" />
                    {pending &&
                    pendingId === freeTemplateId &&
                    pendingLayout === "free" ? (
                      <Loader2 className="size-3.5 animate-spin text-paper/70" />
                    ) : null}
                  </span>
                </button>
              ) : null}

              {styleTemplates.length > 0 ? (
                <p className="mt-4 text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
                  Estruturas prontas
                </p>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                {styleTemplates.map((template) => {
                  const creating =
                    pending &&
                    pendingId === template.template_id &&
                    pendingLayout !== "free" &&
                    (startMode === "plot"
                      ? pendingMode === "plot"
                      : pendingMode === "write");
                  const Icon = selectedStyle
                    ? (STYLE_ICONS[selectedStyle.id] ?? BookOpen)
                    : BookOpen;

                  return (
                    <button
                      key={template.template_id}
                      type="button"
                      role="radio"
                      aria-checked={creating}
                      disabled={pending}
                      onClick={() => {
                        if (startMode === "plot") {
                          chooseStart(template.template_id, "plot");
                          return;
                        }
                        chooseStart(template.template_id, "write", "prestructured");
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
                      <span className="mt-4 text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                        {selectedStyle?.name ?? "Texto"}
                      </span>
                      <span className="mt-1.5 text-xl font-medium tracking-tight text-ink">
                        {template.name}
                      </span>
                      <span className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">
                        {template.description}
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
            </div>
          </>
        ) : (
          <>
            <h2
              id={titleId}
              className="mt-3 max-w-2xl text-3xl font-medium tracking-tight text-ink sm:text-4xl"
            >
              Como este trabalho vai se chamar?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65 sm:text-base">
              Você pode mudar o nome do trabalho sempre que quiser.
            </p>
            <form
              className="mt-10 max-w-xl"
              onSubmit={(event) => {
                event.preventDefault();
                confirmName();
              }}
            >
              <label htmlFor={nameId} className="text-sm font-medium text-ink">
                Nome do trabalho
              </label>
              <input
                id={nameId}
                value={workTitle}
                maxLength={TITLE_MAX}
                autoFocus
                placeholder="Nome do trabalho"
                onChange={(event) => setWorkTitle(event.target.value)}
                className="mt-2 h-14 w-full rounded-2xl border border-ink/15 bg-white px-4 text-lg text-ink outline-none placeholder:text-ink/35"
              />
              <button
                type="submit"
                disabled={pending || workTitle.trim().length < 1}
                className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : "Começar"}
              </button>
            </form>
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
            {step === "style" ? "Cancelar" : "Voltar"}
          </button>
          {step !== "style" ? (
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
      {step === "style" && formatsOverflow ? (
        <button
          type="button"
          onClick={scrollFormats}
          aria-label={formatsAtEnd ? "Voltar ao topo" : "Ver mais formatos"}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 inline-flex size-12 -translate-x-1/2 items-center justify-center rounded-full bg-ink text-paper shadow-lg shadow-black/15 md:hidden"
        >
          {formatsAtEnd ? (
            <ArrowUp className="size-5" strokeWidth={1.8} />
          ) : (
            <ArrowDown className="size-5" strokeWidth={1.8} />
          )}
        </button>
      ) : null}
    </div>,
    document.body,
  );
}

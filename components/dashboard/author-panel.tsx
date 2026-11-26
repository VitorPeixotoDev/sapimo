"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, ChevronDown, Eye, MessageCircle, Share2, Smile } from "lucide-react";
import { BetaReaderDesk } from "@/components/dashboard/beta-reader-desk";
import { ProfileLink } from "@/components/dashboard/profile-link";
import { RostinhoMini } from "@/components/dashboard/tasting-rating-face";
import { ValueHelp } from "@/components/dashboard/value-help";
import type { AuthorBetaDesk } from "@/lib/beta-reader/dal";
import type {
  AuthorPanelActivity,
  AuthorPanelComment,
  AuthorPanelText,
} from "@/lib/dashboard/author-panel";
import {
  type AuthorPanelSectionId,
  type AuthorPanelSectionState,
} from "@/lib/dashboard/author-panel-sections";
import {
  TASTING_CIRCULATION_OPTIONS,
  isTastingCirculationStatus,
  type TastingCirculationStatus,
} from "@/lib/tasting/circulation";
import { estadoPorValor } from "@/lib/tasting/rating";
import { cn } from "@/lib/utils";
import { featureAuthorComment, updateAuthorPanelSections } from "@/src/actions/author-panel";
import { setTastingCirculation } from "@/src/actions/tasting";

const METRICS = [
  {
    key: "views",
    label: "Visualizações",
    icon: Eye,
    help: "Pessoas que abriram um texto em degustação. Cada pessoa conta uma vez em cada texto.",
  },
  {
    key: "shares",
    label: "Recomendações",
    icon: Share2,
    help: "Vezes em que alguém recomendou um texto em degustação.",
  },
  {
    key: "saves",
    label: "Estantes",
    icon: Bookmark,
    help: "Vezes em que alguém guardou um texto na própria estante.",
  },
  {
    key: "comments",
    label: "Comentários",
    icon: MessageCircle,
    help: "Comentários escritos nos textos em degustação.",
  },
  {
    key: "ratings",
    label: "Avaliações",
    icon: Smile,
    help: "Avaliações de satisfação deixadas nos textos em degustação.",
  },
] as const;

export function AuthorPanel({
  authorName,
  activity,
  texts,
  comments,
  betaDesk,
  sections: initialSections,
}: {
  authorName: string;
  activity: AuthorPanelActivity;
  texts: AuthorPanelText[];
  comments: AuthorPanelComment[];
  betaDesk: AuthorBetaDesk;
  sections: AuthorPanelSectionState;
}) {
  const router = useRouter();
  const [sections, setSections] = useState(initialSections);
  const [catalog, setCatalog] = useState(texts);
  const [seenTexts, setSeenTexts] = useState(texts);
  const [notes, setNotes] = useState(comments);
  const [seenComments, setSeenComments] = useState(comments);
  const [featureError, setFeatureError] = useState<string>();
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [commentSource, setCommentSource] = useState<CommentSource>("public");
  const [statusError, setStatusError] = useState<string>();
  const [busyChapterId, setBusyChapterId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const sectionsRef = useRef(initialSections);
  const saveTicket = useRef(0);
  if (texts !== seenTexts) {
    setSeenTexts(texts);
    setCatalog(texts);
  }
  if (comments !== seenComments) {
    setSeenComments(comments);
    setNotes(comments);
  }
  const selected = catalog.find((text) => text.chapterId === selectedId) ?? null;
  const circulating = catalog.filter((text) => text.status === "active").length;
  const scopedComments = selected
    ? notes.filter((comment) => comment.chapterId === selected.chapterId)
    : notes;
  const visibleComments = scopedComments.filter((comment) =>
    commentSource === "beta" ? comment.beta : !comment.beta,
  );

  function toggleFeatured(comment: AuthorPanelComment) {
    const next = !comment.featured;
    setFeatureError(undefined);
    setBusyCommentId(comment.id);
    setNotes((current) =>
      current.map((item) => (item.id === comment.id ? { ...item, featured: next } : item)),
    );
    startTransition(async () => {
      const result = await featureAuthorComment(comment.id, next);
      setBusyCommentId(null);
      if (!result.ok) {
        setNotes((current) =>
          current.map((item) =>
            item.id === comment.id ? { ...item, featured: comment.featured } : item,
          ),
        );
        setFeatureError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function toggleSection(id: AuthorPanelSectionId) {
    const previous = sectionsRef.current;
    const next = { ...previous, [id]: !previous[id] };
    sectionsRef.current = next;
    setSections(next);
    const ticket = ++saveTicket.current;
    startTransition(async () => {
      try {
        const ok = await updateAuthorPanelSections(next);
        if (!ok && ticket === saveTicket.current) {
          sectionsRef.current = previous;
          setSections(previous);
        }
      } catch {
        if (ticket === saveTicket.current) {
          sectionsRef.current = previous;
          setSections(previous);
        }
      }
    });
  }

  function selectText(chapterId: string) {
    setSelectedId((current) => (current === chapterId ? null : chapterId));
  }

  function changeStatus(chapterId: string, value: string) {
    if (!isTastingCirculationStatus(value)) return;
    const previous = catalog;
    setStatusError(undefined);
    setBusyChapterId(chapterId);
    setCatalog((current) =>
      current.map((text) =>
        text.chapterId === chapterId ? { ...text, status: value } : text,
      ),
    );
    startTransition(async () => {
      const result = await setTastingCirculation(chapterId, value);
      setBusyChapterId(null);
      if (!result.ok) {
        setCatalog(previous);
        setStatusError(result.error ?? "Não foi possível mudar o status.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <header>
        <span className="mb-1 block text-[11px] font-bold tracking-widest text-[#948d7f] uppercase">
          Presença
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1a1917] md:text-3xl">
          Painel do Autor
        </h1>
        <p className="mt-1 max-w-xl text-sm text-[#736c5e]">
          {authorName}, a leitura dos seus textos em degustação.
        </p>
      </header>

      <PanelSection
        kicker="Degustação"
        title="Ações"
        titleId="painel-acoes"
        header="inline"
        meta={`${formatCount(circulating)} ${circulating === 1 ? "texto" : "textos"} em circulação`}
        open={sections.acoes}
        onToggle={() => toggleSection("acoes")}
      >
        <div className="flex flex-col gap-3.5">
          <article className="flex flex-col justify-between gap-6 rounded-3xl border border-[#e8e4d8] bg-white p-6 shadow-sm md:flex-row md:items-center md:p-8">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[11px] font-bold tracking-widest text-[#948d7e] uppercase">
                  Soma
                </p>
                <ValueHelp
                  label="Soma"
                  text="A soma de visualizações, recomendações, estantes, comentários e avaliações."
                />
              </div>
              <p className="mt-1 text-5xl font-extrabold tracking-tight text-[#1d1b18] tabular-nums md:text-6xl">
                {formatCount(activity.total)}
              </p>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-[#706a5e] md:text-right md:text-sm">
              Visualizações, recomendações, estantes, comentários e avaliações.
            </p>
          </article>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {METRICS.map((metric) => {
              const Icon = metric.icon;
              const value = activity[metric.key];
              return (
                <article
                  key={metric.key}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border border-[#ebe7dc] bg-white p-5 shadow-sm transition hover:border-[#ded7c4]",
                    metric.key === "ratings" && "col-span-2 sm:col-span-1",
                  )}
                >
                  <div className="mb-3 flex items-center justify-between text-[#8b8475]">
                    <Icon className="size-4" strokeWidth={1.6} />
                    <ValueHelp label={metric.label} text={metric.help} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#1b1917] tabular-nums">
                      {formatCount(value)}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#797365]">{metric.label}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </PanelSection>

      <div className="rounded-3xl border border-[#e8e4d8] bg-white p-6 shadow-sm md:p-8">
        <PanelSection
          title="Leitores Beta"
          titleId="painel-leitores"
          meta={betaDeskMeta(betaDesk)}
          embedded
          open={sections.leitores}
          onToggle={() => toggleSection("leitores")}
        >
          <BetaReaderDesk desk={betaDesk} />
        </PanelSection>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PanelSection
            title="Comentários"
            titleId="painel-comentarios"
            meta={`${formatCount(visibleComments.length)} ${visibleComments.length === 1 ? "comentário" : "comentários"}`}
            open={sections.comentarios}
            onToggle={() => toggleSection("comentarios")}
          >
            <p className="text-xs text-[#706b5f]">
              {selected
                ? `O que escreveram em ${textLabel(selected)}. Marque os que devem aparecer na sua página.`
                : "Tudo o que escreveram sobre os trechos que você disponibilizou. Marque os que devem aparecer na sua página."}
            </p>
            <div
              role="group"
              aria-label="Origem dos comentários"
              className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-[#f4f1e9] p-1"
            >
              <CommentSourceButton
                pressed={commentSource === "public"}
                label="Leitores"
                count={scopedComments.filter((comment) => !comment.beta).length}
                onClick={() => setCommentSource("public")}
              />
              <CommentSourceButton
                pressed={commentSource === "beta"}
                label="Leitores beta"
                count={scopedComments.filter((comment) => comment.beta).length}
                onClick={() => setCommentSource("beta")}
              />
            </div>
            <div className="mt-4 max-h-[32rem] overflow-y-auto overscroll-contain pr-1">
              {visibleComments.length === 0 ? (
                <EmptyNote
                  title={
                    commentSource === "beta"
                      ? "Nenhum comentário de leitor beta"
                      : "Nenhum comentário de leitores"
                  }
                  body={
                    commentSource === "beta"
                      ? "Quando um leitor beta comentar um texto exclusivo, a nota aparece aqui."
                      : selected
                        ? "Este texto ainda não recebeu comentários de leitores."
                        : "Quando alguém comentar um texto em degustação pública, a nota aparece aqui."
                  }
                />
              ) : (
                <ul className="flex flex-col gap-3.5">
                  {visibleComments.map((comment) => (
                    <li key={comment.id}>
                      <article className="space-y-3 rounded-2xl border border-[#ebe6dc] bg-white p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            <ProfileLink
                              userId={comment.readerId}
                              name={comment.readerName}
                              image={comment.readerImage}
                              author={comment.author}
                            />
                            <CommentReaction score={comment.reaction} />
                          </div>
                          <time
                            dateTime={comment.createdAt}
                            className="shrink-0 text-[11px] text-[#938d81]"
                          >
                            {formatWhen(comment.createdAt)}
                          </time>
                        </div>
                        <p className="text-[11px] font-medium text-[#7d776a]">
                          {comment.bookTitle} · {comment.chapterTitle}
                        </p>
                        {comment.quote ? (
                          <p className="rounded-r-lg border-l-2 border-[#d5cfbe] bg-[#fbfaf7] py-1 pl-3.5 text-xs text-[#6e685a] italic">
                            “{comment.quote}”
                          </p>
                        ) : null}
                        <p className="text-xs font-medium whitespace-pre-wrap text-[#292723]">
                          {comment.body}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-pressed={comment.featured}
                            disabled={busyCommentId === comment.id}
                            onClick={() => toggleFeatured(comment)}
                            className={cn(
                              "inline-flex h-8 items-center rounded-full px-3 text-[11px] font-semibold disabled:opacity-50",
                              comment.featured
                                ? "bg-[#1c1b1a] text-white"
                                : "border border-[#ded8c9] bg-white text-[#454139]",
                            )}
                          >
                            {comment.featured ? "Na página" : "Exibir na página"}
                          </button>
                          {comment.beta ? (
                            <Link
                              href={`/editor/${comment.manuscriptId}?ofensiva=1#devolutiva-card-${comment.id}`}
                              className="inline-flex h-8 items-center rounded-full border border-[#ded8c9] bg-white px-3 text-[11px] font-semibold text-[#454139]"
                            >
                              Devolutiva
                            </Link>
                          ) : null}
                        </div>
                      </article>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {featureError ? <p className="mt-3 text-xs text-[#a63b2c]">{featureError}</p> : null}
          </PanelSection>
        </div>

        <PanelSection
          title="Textos"
          titleId="painel-textos"
          meta={`${formatCount(catalog.length)} ${catalog.length === 1 ? "texto" : "textos"}`}
          open={sections.textos}
          onToggle={() => toggleSection("textos")}
        >
          <p className="text-xs text-[#706b5f]">
            {selected
              ? `Comentários filtrados por ${textLabel(selected)}. Toque de novo para ver todos.`
              : "Obras em degustação. Toque em um texto para filtrar os comentários e use o status para mantê-lo ativo ou em revisão."}
          </p>
          {catalog.length === 0 ? (
            <EmptyNote
              title="Nenhum texto em degustação"
              body="Quando você disponibilizar um trecho, ele aparece aqui."
            />
          ) : (
            <div role="group" aria-label="Textos em degustação" className="mt-4 flex flex-col gap-3">
              {catalog.map((text) => {
                const pressed = text.chapterId === selected?.chapterId;
                return (
                  <article
                    key={text.chapterId}
                    className={cn(
                      "rounded-2xl border-2 p-4 shadow-sm transition",
                      pressed
                        ? "border-[#1c1b1a] bg-[#f3eee2] shadow-[0_10px_28px_rgba(28,27,26,0.1)]"
                        : "border-[#ebe6dc] bg-white hover:border-[#ded6c2]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        aria-pressed={pressed}
                        onClick={() => selectText(text.chapterId)}
                        className="min-w-0 flex-1 rounded-xl text-left focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-[10px] font-bold tracking-wider text-[#8f887b] uppercase">
                            {text.formLabel}
                          </span>
                          {pressed ? (
                            <span className="rounded-full bg-[#1c1b1a] px-2 py-0.5 text-[10px] font-semibold text-white">
                              Selecionado
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-bold text-[#23211e]">
                          {text.bookTitle}
                        </span>
                        {text.chapterTitle !== text.bookTitle ? (
                          <span className="mt-0.5 block truncate text-[11px] text-[#7a7467]">
                            {text.chapterTitle}
                          </span>
                        ) : null}
                        <span className="mt-3 flex items-center gap-3 border-t border-[#f4f1e8] pt-3 text-[11px] text-[#868072]">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="size-3" strokeWidth={1.6} aria-hidden />
                            {formatCount(text.views)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle className="size-3" strokeWidth={1.6} aria-hidden />
                            {formatCount(text.comments)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Smile className="size-3" strokeWidth={1.6} aria-hidden />
                            {formatCount(text.ratings)}
                          </span>
                        </span>
                      </button>
                      <TastingStatusControl
                        label={text.bookTitle}
                        status={text.status}
                        busy={busyChapterId === text.chapterId}
                        onChange={(status) => changeStatus(text.chapterId, status)}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {statusError ? <p className="mt-3 text-xs text-[#a63b2c]">{statusError}</p> : null}
        </PanelSection>
      </div>
    </div>
  );
}

function TastingStatusControl({
  label,
  status,
  busy,
  onChange,
}: {
  label: string;
  status: TastingCirculationStatus;
  busy: boolean;
  onChange: (status: TastingCirculationStatus) => void;
}) {
  return (
    <label className="inline-flex shrink-0 items-center gap-1.5">
      <span
        className={cn(
          "size-2.5 rounded-full",
          status === "active" ? "bg-emerald-500" : "bg-amber-400",
        )}
        aria-hidden
      />
      <select
        value={status}
        disabled={busy}
        aria-label={`Status de ${label}`}
        onChange={(event) => {
          if (isTastingCirculationStatus(event.target.value)) {
            onChange(event.target.value);
          }
        }}
        className="max-w-[9.5rem] rounded-full border border-[#ded8c9] bg-white py-1 pr-6 pl-2.5 text-[11px] font-semibold text-[#454139] disabled:opacity-60"
      >
        {TASTING_CIRCULATION_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const REACTION_TONE: Record<number, string> = {
  0: "bg-[#fcedeb] text-[#a63b2c]",
  1: "bg-[#f4f1e9] text-[#696356]",
  2: "bg-[#e8f6ec] text-[#1b7f36]",
};

type CommentSource = "public" | "beta";

function CommentSourceButton({
  pressed,
  label,
  count,
  onClick,
}: {
  pressed: boolean;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold",
        pressed ? "bg-white text-[#1c1b1a] shadow-sm" : "text-[#6f695c]",
      )}
    >
      {label}
      <span className={cn("tabular-nums", pressed ? "text-[#6f695c]" : "text-[#948d7f]")}>
        {formatCount(count)}
      </span>
    </button>
  );
}

function CommentReaction({ score }: { score: AuthorPanelComment["reaction"] }) {
  if (score == null) return null;
  const estado = estadoPorValor(score);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
        REACTION_TONE[score],
      )}
    >
      <RostinhoMini estado={score} />
      Reação: {estado.label}
    </span>
  );
}

function PanelSection({
  title,
  titleId,
  kicker,
  meta,
  open,
  onToggle,
  heading = "h2",
  header,
  embedded = false,
  children,
}: {
  title: string;
  titleId: string;
  kicker?: string;
  meta?: string;
  open: boolean;
  onToggle: () => void;
  heading?: "h1" | "h2";
  header?: "page" | "inline" | "title";
  embedded?: boolean;
  children: ReactNode;
}) {
  const Heading = heading;
  const panelId = `${titleId}-painel`;
  const layout = header ?? (heading === "h1" ? "page" : "title");
  const chevron = (
    <ChevronDown
      className={cn(
        "size-3.5 shrink-0 text-[#968f82] transition-transform",
        open && "rotate-180",
      )}
      strokeWidth={2}
      aria-hidden
    />
  );
  const toggleClass =
    "inline-flex min-h-11 items-center gap-2 rounded-2xl text-left focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none";

  return (
    <section aria-labelledby={titleId}>
      {layout === "page" ? (
        <div>
          {kicker ? (
            <span className="mb-1 block text-[11px] font-bold tracking-widest text-[#948d7f] uppercase">
              {kicker}
            </span>
          ) : null}
          <Heading
            id={titleId}
            className="text-2xl font-extrabold tracking-tight text-[#1a1917] md:text-3xl"
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={onToggle}
              className={toggleClass}
            >
              {title}
              {chevron}
            </button>
          </Heading>
        </div>
      ) : layout === "inline" ? (
        <div className="flex items-center justify-between gap-3">
          <Heading id={titleId} className="min-w-0">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={onToggle}
              className={toggleClass}
            >
              {kicker ? (
                <span className="text-[11px] font-bold tracking-wider text-[#918a7c] uppercase">
                  {kicker}
                </span>
              ) : null}
              <span className="text-sm font-bold text-[#1f1d19]">{title}</span>
              {chevron}
            </button>
          </Heading>
          {meta ? (
            <span className="shrink-0 rounded-full bg-[#eeebe3] px-2.5 py-1 text-xs font-medium text-[#8f897d]">
              {meta}
            </span>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            "flex items-center justify-between gap-3",
            embedded && open && "border-b border-[#f0ece1] pb-4",
          )}
        >
          <Heading id={titleId} className="min-w-0 text-lg font-bold text-[#1d1b18]">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={onToggle}
              className={toggleClass}
            >
              {title}
              {chevron}
              {embedded && meta ? (
                <span className="ml-1 rounded-full bg-[#f4f1e9] px-2 py-0.5 text-xs font-semibold text-[#696356]">
                  {meta}
                </span>
              ) : null}
            </button>
          </Heading>
          {!embedded && meta ? (
            <span className="shrink-0 text-xs font-bold text-[#807a6d]">{meta}</span>
          ) : null}
        </div>
      )}
      {open ? (
        <div id={panelId} className={cn(layout === "page" ? "mt-1" : embedded ? "mt-6" : "mt-4")}>
          {children}
        </div>
      ) : null}
    </section>
  );
}

function EmptyNote({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-4 rounded-2xl border border-[#eeebe2] bg-[#fcfbfa] px-4 py-6">
      <p className="text-xs font-bold text-[#454139]">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-[#8c8678]">{body}</p>
    </div>
  );
}

function betaDeskMeta(desk: AuthorBetaDesk) {
  const active = `${formatCount(desk.betas.length)} ${desk.betas.length === 1 ? "ativo" : "ativos"}`;
  if (desk.requests.length === 0) return active;
  const asks = `${formatCount(desk.requests.length)} ${desk.requests.length === 1 ? "pedido" : "pedidos"}`;
  return `${asks} · ${active}`;
}

function textLabel(text: AuthorPanelText) {
  if (text.chapterTitle === text.bookTitle) return text.chapterTitle;
  return `${text.chapterTitle} · ${text.bookTitle}`;
}

function formatCount(value: number) {
  return value.toLocaleString("pt-BR");
}

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MessageSquareText, Users } from "lucide-react";
import { NoticeBadge } from "@/components/dashboard/notice-badge";
import { authorProfileHref } from "@/lib/authors/paths";
import {
  highlightsForParagraph,
  splitHighlightedText,
} from "@/lib/tasting/highlights";
import type { TastingComment } from "@/lib/tasting/types";
import type {
  DevolutivaComment,
  ManuscriptDevolutivas,
} from "@/lib/tasting/devolutivas";
import { cn } from "@/lib/utils";
import {
  ignoreBetaFeedback,
  restoreBetaFeedback,
} from "@/src/actions/devolutivas";

type PassageFilter = "open" | "ignored";

export function Devolutivas({
  data,
  className,
  onOpenInEditor,
}: {
  data: ManuscriptDevolutivas;
  className?: string;
  onOpenInEditor?: (comment: DevolutivaComment) => void;
}) {
  const [comments, setComments] = useState(data.comments);
  const [readerId, setReaderId] = useState<string | null>(null);
  const [chapterId, setChapterId] = useState("all");
  const [passage, setPassage] = useState<PassageFilter>("open");
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);
  const hashApplied = useRef(false);

  useEffect(() => {
    setComments(data.comments);
  }, [data.comments]);

  useEffect(() => {
    if (hashApplied.current) return;
    const commentId = commentIdFromLocationHash();
    if (!commentId) return;
    const comment = comments.find((item) => item.id === commentId);
    if (!comment) return;
    hashApplied.current = true;
    setPendingAnchor(comment.id);
    setActiveId(comment.id);
    setPassage(comment.ignored ? "ignored" : "open");
    setReaderId(null);
    setChapterId("all");
    setQuery("");
  }, [comments]);

  useEffect(() => {
    if (!pendingAnchor) return;
    const comment = comments.find((item) => item.id === pendingAnchor);
    if (!comment) return;
    const passageMatches = (passage === "ignored") === comment.ignored;
    if (!passageMatches || readerId || chapterId !== "all" || query.trim()) return;

    const frame = window.requestAnimationFrame(() => {
      const card = document.getElementById(`devolutiva-card-${comment.id}`);
      if (!card) return;
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const mark =
        document.getElementById(`devolutiva-${comment.id}`) ??
        document.getElementById(`devolutiva-note-${comment.id}`);
      (mark ?? card).scrollIntoView({ behavior: "smooth", block: "center" });
      setPendingAnchor(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [chapterId, comments, passage, pendingAnchor, query, readerId]);

  const chapterTitle = useMemo(() => {
    const titles = new Map<string, string>();
    for (const chapter of data.chapters) titles.set(chapter.chapterId, chapter.title);
    return titles;
  }, [data.chapters]);

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("pt-BR");
    return comments.filter((comment) => {
      if ((passage === "ignored") !== comment.ignored) return false;
      if (readerId && comment.userId !== readerId) return false;
      if (chapterId !== "all" && comment.chapterId !== chapterId) return false;
      if (!needle) return true;
      const haystack = `${comment.body} ${comment.quote ?? ""} ${comment.readerName}`.toLocaleLowerCase(
        "pt-BR",
      );
      return haystack.includes(needle);
    });
  }, [chapterId, comments, passage, query, readerId]);

  function analyze(comment: DevolutivaComment) {
    setActiveId(comment.id);
    window.requestAnimationFrame(() => {
      const mark =
        document.getElementById(`devolutiva-${comment.id}`) ??
        document.getElementById(`devolutiva-note-${comment.id}`);
      const chapter = data.chapters.find((item) => item.chapterId === comment.chapterId);
      const paragraph = chapter ? anchorParagraph(comment, chapter.paragraphs) : null;
      const fallback =
        paragraph == null
          ? null
          : document.querySelector(
              `[data-chapter="${comment.chapterId}"] [data-p="${paragraph}"]`,
            );
      (mark ?? fallback)?.scrollIntoView({ behavior: "smooth", block: "center" });
      document
        .getElementById(`devolutiva-card-${comment.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function step(direction: 1 | -1) {
    if (visible.length === 0) return;
    const index = visible.findIndex((comment) => comment.id === activeId);
    const nextIndex =
      index < 0
        ? direction > 0
          ? 0
          : visible.length - 1
        : (index + direction + visible.length) % visible.length;
    const next = visible[nextIndex];
    if (next) analyze(next);
  }

  async function setIgnored(comment: DevolutivaComment, ignored: boolean) {
    setError(undefined);
    const previous = comments;
    setPendingId(comment.id);
    setComments((current) =>
      current.map((item) => (item.id === comment.id ? { ...item, ignored } : item)),
    );
    if (ignored && activeId === comment.id) setActiveId(null);
    const result = ignored
      ? await ignoreBetaFeedback(comment.id)
      : await restoreBetaFeedback(comment.id);
    setPendingId(null);
    if (!result.ok) {
      setComments(previous);
      setError(result.error ?? "Não foi possível atualizar o comentário.");
    }
  }

  const openCount = comments.filter((comment) => !comment.ignored).length;
  const selectedReader = data.readers.find((reader) => reader.userId === readerId);

  return (
    <div className={className}>
      <ReaderFeed
        readers={data.readers}
        comments={comments}
        selectedId={readerId}
        onSelect={setReaderId}
      />
      <div className="flex flex-col md:flex-row md:items-start">
        <article aria-readonly="true" className="min-w-0 flex-1 px-4 py-6 md:px-8">
          {data.chapters.length === 0 ? (
            <EmptyReading
              title="Nenhum texto em degustação"
              body="Quando um trecho for para os leitores beta, a leitura e os comentários deles aparecem aqui."
            />
          ) : (
            <div className="mx-auto w-full max-w-2xl">
              {data.chapters.map((chapter) => (
                <section key={chapter.chapterId} data-chapter={chapter.chapterId} className="mb-12">
                  <h2 className="mb-6 text-xs font-medium tracking-[0.18em] text-ink/45 uppercase">
                    {chapter.title}
                  </h2>
                  {chapter.paragraphs.map((paragraph, index) => (
                    <Passage
                      key={`${chapter.chapterId}-${index}`}
                      chapterId={chapter.chapterId}
                      index={index}
                      text={paragraph}
                      comments={visible.filter(
                        (comment) =>
                          comment.chapterId === chapter.chapterId &&
                          anchorParagraph(comment, chapter.paragraphs) === index,
                      )}
                      activeId={activeId}
                    />
                  ))}
                </section>
              ))}
            </div>
          )}
        </article>

        <aside className="flex w-full shrink-0 flex-col border-t border-white/60 bg-white/55 md:sticky md:top-4 md:max-h-[calc(100dvh-4.5rem)] md:w-80 md:self-start md:overflow-hidden md:border-t-0 md:border-l">
          <div className="flex items-center justify-between gap-3 border-b border-white/60 px-4 py-3">
            <div>
              <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                Devolutivas
              </p>
              <p className="mt-0.5 text-xs text-ink/55">
                {openCount === 1 ? "1 em aberto" : `${openCount.toLocaleString("pt-BR")} em aberto`}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <IconStep label="Comentário anterior" onClick={() => step(-1)} disabled={visible.length === 0}>
                <ChevronLeft className="size-4" />
              </IconStep>
              <IconStep label="Próximo comentário" onClick={() => step(1)} disabled={visible.length === 0}>
                <ChevronRight className="size-4" />
              </IconStep>
            </div>
          </div>

          <div className="flex flex-col gap-3 px-4 py-3">
            <p className="text-xs leading-relaxed text-ink/55">
              Somente leitura. O texto é o que foi posto em degustação.
            </p>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar comentário"
              aria-label="Buscar comentário"
              className="h-10 rounded-2xl border border-white/60 bg-white/70 px-3 text-sm text-ink outline-none placeholder:text-ink/40"
            />
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-ink/5 p-1">
              <FilterButton
                pressed={passage === "open"}
                onClick={() => setPassage("open")}
                label="Em aberto"
              />
              <FilterButton
                pressed={passage === "ignored"}
                onClick={() => setPassage("ignored")}
                label="Visualizados"
              />
            </div>
            {data.chapters.length > 1 ? (
              <label className="flex flex-col gap-1 text-[11px] font-medium text-ink/50">
                Trecho
                <select
                  value={chapterId}
                  onChange={(event) => setChapterId(event.target.value)}
                  className="h-10 rounded-2xl border border-white/60 bg-white/70 px-3 text-sm font-normal text-ink outline-none"
                >
                  <option value="all">Todos os trechos</option>
                  {data.chapters.map((chapter) => (
                    <option key={chapter.chapterId} value={chapter.chapterId}>
                      {chapter.title}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {selectedReader ? (
              <p className="flex items-center justify-between gap-2 text-xs text-ink/60">
                <span className="truncate">Só de {selectedReader.name}</span>
                <button
                  type="button"
                  onClick={() => setReaderId(null)}
                  className="shrink-0 font-medium text-ink"
                >
                  Ver todos
                </button>
              </p>
            ) : null}
          </div>

          <ul className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
            {visible.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-ink/15 px-3 py-6 text-center text-sm text-ink/55">
                {passage === "ignored"
                  ? "Nenhum comentário visualizado neste recorte."
                  : "Nenhum comentário de leitor beta neste recorte."}
              </li>
            ) : (
              visible.map((comment) => {
                const anchored = canAnchor(comment, data.chapters);
                const active = comment.id === activeId;
                return (
                  <li
                    key={comment.id}
                    id={`devolutiva-card-${comment.id}`}
                    className={cn(
                      "rounded-2xl border bg-white/80 p-3 shadow-sm shadow-black/5",
                      active ? "border-ink" : "border-white/70",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={authorProfileHref(comment.userId)}
                        className="truncate text-sm font-medium text-ink hover:underline"
                      >
                        {comment.readerName}
                      </Link>
                      <time dateTime={comment.createdAt} className="shrink-0 text-[11px] text-ink/45">
                        {formatWhen(comment.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1 text-[11px] text-ink/45">
                      {chapterTitle.get(comment.chapterId) ?? "Trecho"}
                    </p>
                    {comment.quote ? (
                      <p className="mt-2 border-l-2 border-[#e0c98a] pl-2 text-xs text-ink/60 italic">
                        “{comment.quote}”
                      </p>
                    ) : (
                      <p className="mt-2 text-[11px] text-ink/45">Comentário geral</p>
                    )}
                    <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink">
                      {comment.body}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {anchored ? (
                        <button
                          type="button"
                          onClick={() => analyze(comment)}
                          className="inline-flex h-9 items-center rounded-full bg-ink px-3 text-xs font-medium text-paper"
                        >
                          Analisar
                        </button>
                      ) : null}
                      {comment.quote && onOpenInEditor ? (
                        <button
                          type="button"
                          onClick={() => onOpenInEditor(comment)}
                          className="inline-flex h-9 items-center rounded-full border border-ink/15 bg-white px-3 text-xs font-medium text-ink"
                        >
                          Ir para o texto
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={pendingId === comment.id}
                        onClick={() => void setIgnored(comment, !comment.ignored)}
                        className="inline-flex h-9 items-center rounded-full border border-ink/15 bg-white px-3 text-xs font-medium text-ink/70 disabled:opacity-50"
                      >
                        {comment.ignored ? "Reabrir" : "Visualizar"}
                      </button>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
          {error ? <p className="px-4 pb-4 text-xs text-[#a63b2c]">{error}</p> : null}
        </aside>
      </div>
    </div>
  );
}

function ReaderFeed({
  readers,
  comments,
  selectedId,
  onSelect,
}: {
  readers: ManuscriptDevolutivas["readers"];
  comments: DevolutivaComment[];
  selectedId: string | null;
  onSelect: (userId: string | null) => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const scrollRoot = bar.closest("[data-editor-scroll]");
    const observer = new IntersectionObserver(
      ([entry]) => setExpanded(Boolean(entry?.isIntersecting)),
      {
        root: scrollRoot instanceof Element ? scrollRoot : null,
        threshold: 0,
        rootMargin: "-8px 0px 0px 0px",
      },
    );
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className="pointer-events-none sticky top-4 z-40 h-0">
        {expanded || readers.length === 0 ? null : (
          <div className="pointer-events-auto mr-3 ml-16 md:mr-[21.5rem]">
            <ul
              aria-label="Leitores beta"
              className="inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-white/50 bg-white/80 p-1 shadow-sm shadow-black/5 backdrop-blur-md scrollbar-none"
            >
              <li className="shrink-0">
                <button
                  type="button"
                  aria-pressed={selectedId == null}
                  aria-label="Todos os leitores beta"
                  onClick={() => onSelect(null)}
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-xl",
                    selectedId == null ? "bg-ink text-paper" : "text-ink/70 hover:bg-white",
                  )}
                >
                  <Users className="size-3.5" strokeWidth={1.6} />
                </button>
              </li>
              {readers.map((reader) => {
                const count = openCountFor(comments, reader.userId);
                const selected = selectedId === reader.userId;
                return (
                  <li key={reader.userId} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={selected}
                      aria-label={reader.name}
                      onClick={() => onSelect(selected ? null : reader.userId)}
                      className={cn(
                        "relative inline-flex size-8 items-center justify-center rounded-full",
                        selected && "ring-2 ring-ink",
                      )}
                    >
                      <Avatar name={reader.name} image={reader.image} size="sm" />
                      {count > 0 ? (
                        <span aria-hidden className="absolute -top-1 -right-1">
                          <NoticeBadge count={count} className="ml-0 h-4 min-w-4 px-1 text-[9px]" />
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    <div
      ref={barRef}
      aria-hidden={!expanded}
      inert={!expanded ? true : undefined}
      className="shrink-0 border-b border-white/60 bg-white/40 px-4 py-3"
    >
      <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
        Leitores beta
      </p>
      {readers.length === 0 ? (
        <p className="mt-2 text-sm text-ink/55">Nenhum leitor beta neste texto.</p>
      ) : (
        <ul className="mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <li className="shrink-0">
            <button
              type="button"
              aria-pressed={selectedId == null}
              onClick={() => onSelect(null)}
              className={cn(
                "flex h-full w-24 flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-xs font-medium",
                selectedId == null
                  ? "border-ink bg-white text-ink"
                  : "border-white/70 bg-white/60 text-ink/70",
              )}
            >
              <Users className="size-4" strokeWidth={1.6} />
              Todos
            </button>
          </li>
          {readers.map((reader) => {
            const count = openCountFor(comments, reader.userId);
            const selected = selectedId === reader.userId;
            return (
              <li key={reader.userId} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(selected ? null : reader.userId)}
                  className={cn(
                    "flex w-28 flex-col items-center gap-2 rounded-2xl border px-2 py-3",
                    selected
                      ? "border-ink bg-white text-ink"
                      : "border-white/70 bg-white/60 text-ink/75",
                  )}
                >
                  <span className="relative">
                    <Avatar name={reader.name} image={reader.image} />
                    {count > 0 ? (
                      <span aria-hidden className="absolute -top-1.5 -right-2">
                        <NoticeBadge count={count} className="ml-0" />
                      </span>
                    ) : null}
                  </span>
                  <span className="w-full truncate text-center text-xs font-medium">
                    {reader.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
    </>
  );
}

function openCountFor(comments: DevolutivaComment[], userId: string) {
  return comments.filter((comment) => comment.userId === userId && !comment.ignored).length;
}

function Passage({
  chapterId,
  index,
  text,
  comments,
  activeId,
}: {
  chapterId: string;
  index: number;
  text: string;
  comments: DevolutivaComment[];
  activeId: string | null;
}) {
  const scene = text === "* * *";
  const parts = splitHighlightedText(
    text,
    highlightsForParagraph(
      comments.map((comment) => highlightSource(comment, index, text)),
      index,
      text,
    ),
  );

  return (
    <div data-chapter-passage={chapterId}>
      <p
        data-p={index}
        className={cn(
          "text-[1.05rem] leading-8 text-ink",
          scene ? "my-8 text-center tracking-[0.4em] text-ink/45" : "mb-2 whitespace-pre-wrap",
          !text && "mb-4 min-h-4",
        )}
      >
        {parts.map((part, partIndex) =>
          part.id ? (
            <mark
              key={`${part.id}-${partIndex}`}
              id={`devolutiva-${part.id}`}
              className={cn(
                "rounded-sm bg-[#f6e7bf] px-0.5 text-inherit",
                activeId === part.id && "bg-[#efd48a] ring-2 ring-[#c6a15a]",
              )}
            >
              {part.text}
            </mark>
          ) : (
            <span key={partIndex}>{part.text}</span>
          ),
        )}
      </p>
      {comments.length > 0 ? (
        <ul className="mb-6 flex flex-col gap-2">
          {comments.map((comment) => (
            <li
              key={comment.id}
              id={`devolutiva-note-${comment.id}`}
              className={cn(
                "rounded-2xl border px-3 py-2 text-sm",
                activeId === comment.id
                  ? "border-[#c6a15a] bg-[#fbf6ea]"
                  : "border-[#eadcb6] bg-[#fbf8f1]",
              )}
            >
              <p className="text-xs font-medium text-ink/70">{comment.readerName}</p>
              <p className="mt-1 leading-relaxed whitespace-pre-wrap text-ink">{comment.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mb-4" />
      )}
    </div>
  );
}

function Avatar({
  name,
  image,
  size = "md",
}: {
  name: string;
  image: string | null;
  size?: "sm" | "md";
}) {
  const dimension = size === "sm" ? "size-8" : "size-10";
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        className={cn(dimension, "rounded-full object-cover")}
      />
    );
  }
  return (
    <span
      className={cn(
        dimension,
        "inline-flex items-center justify-center rounded-full bg-ink/10 font-medium text-ink",
        size === "sm" ? "text-[11px]" : "text-sm",
      )}
    >
      {name.slice(0, 1).toUpperCase() || "L"}
    </span>
  );
}

function FilterButton({
  pressed,
  onClick,
  label,
}: {
  pressed: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "h-9 rounded-xl text-xs font-medium",
        pressed ? "bg-white text-ink shadow-sm" : "text-ink/55",
      )}
    >
      {label}
    </button>
  );
}

function IconStep({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-8 items-center justify-center rounded-xl text-ink/70 hover:bg-white disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function EmptyReading({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
      <MessageSquareText className="size-8 text-ink/35" strokeWidth={1.4} />
      <p className="mt-4 text-base font-medium text-ink">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-ink/60">{body}</p>
    </div>
  );
}

function commentIdFromLocationHash() {
  if (typeof window === "undefined") return null;
  const raw = window.location.hash.slice(1);
  const prefix = "devolutiva-card-";
  if (!raw.startsWith(prefix)) return null;
  try {
    return decodeURIComponent(raw.slice(prefix.length));
  } catch {
    return null;
  }
}

function canAnchor(comment: DevolutivaComment, chapters: ManuscriptDevolutivas["chapters"]) {
  const chapter = chapters.find((item) => item.chapterId === comment.chapterId);
  if (!chapter) return false;
  return anchorParagraph(comment, chapter.paragraphs) != null;
}

function anchorParagraph(comment: DevolutivaComment, paragraphs: string[]) {
  const stored = comment.paragraphIndex;
  if (stored != null && paragraphs[stored] != null) {
    const text = paragraphs[stored];
    const offsetsFit =
      comment.startOffset != null &&
      comment.endOffset != null &&
      comment.endOffset <= text.length &&
      comment.endOffset > comment.startOffset;
    if (!comment.quote || text.includes(comment.quote) || offsetsFit) return stored;
  }
  if (comment.quote) {
    const found = paragraphs.findIndex((text) => text.includes(comment.quote ?? ""));
    if (found >= 0) return found;
  }
  return null;
}

function highlightSource(
  comment: DevolutivaComment,
  index: number,
  text: string,
): TastingComment {
  const sameParagraph = comment.paragraphIndex === index;
  const offsetsFit =
    sameParagraph &&
    comment.startOffset != null &&
    comment.endOffset != null &&
    comment.endOffset > comment.startOffset &&
    comment.endOffset <= text.length;
  return {
    id: comment.id,
    body: comment.body,
    quote: comment.quote,
    paragraphIndex: index,
    startOffset: offsetsFit ? comment.startOffset : null,
    endOffset: offsetsFit ? comment.endOffset : null,
    createdAt: comment.createdAt,
    userId: comment.userId,
    authorName: comment.readerName,
    authorImage: comment.readerImage,
    isAuthor: false,
    own: false,
  };
}

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

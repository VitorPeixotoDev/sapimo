"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
  type UIEvent,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlignJustify,
  AlignLeft,
  ChevronLeft,
  Loader2,
  MessageCircle,
  Settings2,
  X,
} from "lucide-react";
import {
  HighlightedParagraph,
  ReadingNoteCard,
  ReadingNoteComposer,
  ReadingNoteToolbar,
} from "@/components/dashboard/reading-note";
import { TastingRating } from "@/components/dashboard/tasting-rating";
import { AuthorLink } from "@/components/dashboard/author-link";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { LibrarySaveButton } from "@/components/dashboard/library-save-button";
import { authorProfileHref } from "@/lib/authors/paths";
import { MAX_TASTING_WORDS } from "@/lib/tasting/constants";
import {
  clampFontStep,
  estimatePageCount,
  DEFAULT_READING_PREFERENCES,
  getReadingTheme,
  loadReadingPreferences,
  READING_FONT_STEPS,
  READING_THEMES,
  readingFontFamily,
  saveReadingPreferences,
  type ReadingPreferences,
  type ReadingThemeId,
} from "@/lib/tasting/reader";
import {
  readSelectionAnchor,
  selectionToolbarPoint,
  type QuoteAnchor,
} from "@/lib/tasting/highlights";
import type {
  TastingChapter,
  TastingComment,
  TastingListItem,
} from "@/lib/tasting/types";
import { getTastingChapter, postTastingComment } from "@/src/actions/tasting";
import { cn } from "@/lib/utils";

export function TastingReader({
  chapterId,
  preview,
  onClose,
}: {
  chapterId: string;
  preview?: TastingListItem;
  onClose: () => void;
}) {
  const titleId = useId();
  const [chapter, setChapter] = useState<TastingChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [comments, setComments] = useState<TastingComment[]>([]);
  const [draft, setDraft] = useState("");
  const [quoteDraft, setQuoteDraft] = useState("");
  const [commentError, setCommentError] = useState<string>();
  const [pendingComment, startComment] = useTransition();

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      setError(undefined);
      const result = await getTastingChapter(chapterId);
      if (cancelled) return;
      if (!result.chapter) {
        setError("Este trecho não está mais disponível.");
        setLoading(false);
        return;
      }
      setChapter(result.chapter);
      setComments(result.chapter.comments ?? []);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const title = chapter?.bookTitle ?? preview?.bookTitle ?? "Degustação";
  const authorId = chapter?.authorId ?? preview?.authorId;
  const authorName = chapter?.authorName ?? preview?.authorName;
  const authorImage = chapter?.authorImage ?? preview?.authorImage ?? null;
  const saved = chapter?.saved ?? preview?.saved ?? false;
  const subtitle = chapter?.chapterTitle ?? preview?.chapterTitle ?? "";

  function submitComment(quote?: QuoteAnchor, onDone?: () => void) {
    const body = (quote ? quoteDraft : draft).trim();
    if (body.length < 2) {
      setCommentError("Escreva um comentário um pouco mais longo.");
      return;
    }
    setCommentError(undefined);
    startComment(async () => {
      const result = await postTastingComment(chapterId, body, quote);
      if (!result.ok) {
        setCommentError(result.error ?? "Não foi possível comentar.");
        return;
      }
      if (quote) setQuoteDraft("");
      else setDraft("");
      const next = await getTastingChapter(chapterId);
      if (next.chapter) {
        setChapter(next.chapter);
        setComments(next.chapter.comments ?? []);
      }
      onDone?.();
    });
  }

  const commentsProps = {
    comments,
    draft,
    quoteDraft,
    error: commentError,
    pending: pendingComment,
    onDraftChange: setDraft,
    onQuoteDraftChange: setQuoteDraft,
    onSubmit: () => submitComment(),
    onSubmitQuote: (quote: QuoteAnchor, onDone: () => void) =>
      submitComment(quote, onDone),
  };

  return createPortal(
    <>
      <MobileTastingReader
        titleId={titleId}
        title={title}
        subtitle={subtitle}
        authorId={authorId}
        authorName={authorName}
        saved={saved}
        chapterId={chapterId}
        chapter={chapter}
        loading={loading}
        error={error}
        onClose={onClose}
        comments={commentsProps}
      />
      <DesktopTastingDialog
        titleId={`${titleId}-desktop`}
        title={title}
        subtitle={subtitle}
        authorId={authorId}
        authorName={authorName}
        authorImage={authorImage}
        saved={saved}
        chapterId={chapterId}
        chapter={chapter}
        loading={loading}
        error={error}
        onClose={onClose}
        comments={commentsProps}
      />
    </>,
    document.body,
  );
}

function MobileTastingReader({
  titleId,
  title,
  subtitle,
  authorId,
  authorName,
  saved,
  chapterId,
  chapter,
  loading,
  error,
  onClose,
  comments,
}: ReaderViewProps) {
  const [prefs, setPrefs] = useState<ReadingPreferences>(
    DEFAULT_READING_PREFERENCES,
  );
  const [prefsReady, setPrefsReady] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [panel, setPanel] = useState<
    "settings" | "notes" | "compose" | "inspect" | null
  >(null);
  const [progress, setProgress] = useState(0);
  const [toolbar, setToolbar] = useState<{
    top: number;
    left: number;
    below: boolean;
  } | null>(null);
  const [pendingNote, setPendingNote] = useState<QuoteAnchor | null>(null);
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const dragged = useRef(false);
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setPrefs(loadReadingPreferences());
    setPrefsReady(true);
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    saveReadingPreferences(prefs);
  }, [prefs, prefsReady]);

  useEffect(() => {
    function syncToolbar() {
      const article = articleRef.current;
      if (!article || panel) {
        setToolbar(null);
        return;
      }
      const point = selectionToolbarPoint(article);
      if (!point) {
        setToolbar(null);
        return;
      }
      const below = point.top < 88;
      setToolbar({
        top: below ? point.bottom : point.top,
        left: Math.min(window.innerWidth - 24, Math.max(24, point.left)),
        below,
      });
    }

    document.addEventListener("selectionchange", syncToolbar);
    document.addEventListener("mouseup", syncToolbar);
    document.addEventListener("touchend", syncToolbar);
    return () => {
      document.removeEventListener("selectionchange", syncToolbar);
      document.removeEventListener("mouseup", syncToolbar);
      document.removeEventListener("touchend", syncToolbar);
    };
  }, [panel]);

  const theme = getReadingTheme(prefs.theme);
  const type = READING_FONT_STEPS[prefs.fontStep] ?? READING_FONT_STEPS[1];
  const wordCount = chapter?.wordCount ?? 0;
  const totalPages = estimatePageCount(wordCount);
  const currentPage = Math.min(
    totalPages,
    Math.max(1, Math.round(progress * (totalPages - 1)) + 1),
  );

  function updatePrefs(patch: Partial<ReadingPreferences>) {
    setPrefs((current) => ({ ...current, ...patch }));
  }

  function onScroll(event: UIEvent<HTMLDivElement>) {
    dragged.current = true;
    const node = event.currentTarget;
    const max = node.scrollHeight - node.clientHeight;
    setProgress(max <= 0 ? 1 : node.scrollTop / max);
  }

  function onPageClick() {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (panel) {
      setPanel(null);
      return;
    }
    if (toolbar) return;
    const selection = window.getSelection()?.toString();
    if (selection) return;
    setChrome((value) => !value);
  }

  function openNoteComposer() {
    const article = articleRef.current;
    if (!article) return;
    const anchor = readSelectionAnchor(article);
    if (!anchor) return;
    window.getSelection()?.removeAllRanges();
    setToolbar(null);
    setPendingNote(anchor);
    comments.onQuoteDraftChange("");
    setChrome(false);
    setPanel("compose");
  }

  const openNote = comments.comments.find((item) => item.id === openNoteId);
  const highlightColor = theme.dark
    ? "rgba(212, 180, 74, 0.38)"
    : "rgba(243, 214, 123, 0.72)";

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col md:hidden"
      style={{
        backgroundColor: theme.background,
        color: theme.foreground,
        fontFamily: readingFontFamily(),
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <header
        className={cn(
          "absolute inset-x-0 top-0 z-20 flex select-none items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-3 transition-opacity duration-200",
          chrome ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        style={{
          background: `linear-gradient(to bottom, ${theme.background} 62%, transparent)`,
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar degustação"
          className="inline-flex size-11 items-center justify-center rounded-full"
        >
          <ChevronLeft className="size-6" strokeWidth={1.6} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <div
            className="h-0.5 w-16 overflow-hidden rounded-full"
            style={{ backgroundColor: `${theme.foreground}22` }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-150"
              style={{
                width: `${Math.round(progress * 100)}%`,
                backgroundColor: theme.foreground,
              }}
            />
          </div>
          <p className="text-[11px] tracking-wide" style={{ color: theme.muted }}>
            {Math.round(progress * 100)}%
          </p>
        </div>
        <LibrarySaveButton chapterId={chapterId} saved={saved} tone="ghost" />
        <button
          type="button"
          onClick={() => setPanel("settings")}
          aria-label="Temas e ajustes"
          className="inline-flex size-11 items-center justify-center rounded-full"
        >
          <Settings2 className="size-5" strokeWidth={1.6} />
        </button>
      </header>

      <div
        className="min-h-0 flex-1 overflow-y-auto px-[1.65rem] pt-24 pb-24"
        onScroll={onScroll}
        onClick={onPageClick}
      >
        {loading ? (
          <div className="flex h-full items-center justify-center opacity-50">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : error ? (
          <p className="pt-12 text-center text-base" style={{ color: theme.muted }}>
            {error}
          </p>
        ) : (
          <>
            <h1
              id={titleId}
              className="text-center text-[1.65rem] leading-snug font-normal italic"
            >
              {title}
            </h1>
            {subtitle ? (
              <p
                className="mt-2 text-center text-sm italic"
                style={{ color: theme.muted }}
              >
                {subtitle}
              </p>
            ) : null}
            {authorId && authorName ? (
              <Link
                href={authorProfileHref(authorId)}
                onClick={(event) => event.stopPropagation()}
                aria-label={`Perfil de ${authorName}, autor`}
                className="mx-auto mt-3 flex w-fit items-center gap-1.5 text-[13px] tracking-wide underline-offset-4 hover:underline"
                style={{ color: theme.muted }}
              >
                {authorName}
                <AuthorMark />
              </Link>
            ) : null}
            <BookFlourish color={theme.muted} />
            {chapter ? (
              <article
                ref={articleRef}
                className={cn(
                  "mx-auto max-w-152 hyphens-auto select-text",
                  prefs.justify ? "text-justify" : "text-left",
                )}
                style={{
                  fontSize: type.size,
                  lineHeight: type.leading,
                  fontWeight: prefs.theme === "bold" ? 500 : 400,
                }}
              >
                {chapter.paragraphs.map((paragraph, index) =>
                  paragraph === "* * *" ? (
                    <p
                      key={`${index}-break`}
                      data-p={index}
                      className="my-8 text-center indent-0 tracking-[0.45em] select-none"
                      style={{ color: theme.muted }}
                    >
                      * * *
                    </p>
                  ) : (
                    <p
                      key={`${index}-${paragraph.slice(0, 24)}`}
                      data-p={index}
                      className={index === 0 ? "indent-0" : "indent-[1.6em]"}
                    >
                      <HighlightedParagraph
                        text={paragraph}
                        paragraphIndex={index}
                        comments={comments.comments}
                        highlightColor={highlightColor}
                        onOpen={(id) => {
                          window.getSelection()?.removeAllRanges();
                          setToolbar(null);
                          setOpenNoteId(id);
                          setPanel("inspect");
                        }}
                      />
                    </p>
                  ),
                )}
              </article>
            ) : null}
            {chapter?.truncated ? (
              <p
                className="mt-10 text-center text-sm italic"
                style={{ color: theme.muted }}
              >
                Primeiras {MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras.
              </p>
            ) : null}
            {chapter ? (
              <>
                <TastingRating
                  chapterId={chapterId}
                  title={title}
                  authorName={authorName}
                  initialScore={chapter.rating}
                  compact
                />
                <TastingComments
                  fieldId="tasting-comment-mobile"
                  scope="general"
                  {...comments}
                />
              </>
            ) : null}
          </>
        )}
      </div>

      <p
        className="pointer-events-none absolute inset-x-0 bottom-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-[11px] tracking-widest"
        style={{ color: theme.muted }}
      >
        {chapter ? currentPage : ""}
      </p>

      {toolbar && !panel ? (
        <ReadingNoteToolbar
          top={toolbar.top}
          left={toolbar.left}
          below={toolbar.below}
          onNote={openNoteComposer}
        />
      ) : null}

      {panel === "settings" ? (
        <ReadingSettingsSheet
          prefs={prefs}
          theme={theme}
          onClose={() => setPanel(null)}
          onChange={updatePrefs}
          onOpenNotes={() => setPanel("notes")}
        />
      ) : null}

      {panel === "notes" ? (
        <ReadingSheet
          title="Notas"
          theme={theme}
          onClose={() => setPanel(null)}
        >
          <TastingComments fieldId="tasting-comment-mobile" scope="passages" {...comments} />
        </ReadingSheet>
      ) : null}

      {panel === "compose" && pendingNote ? (
        <ReadingSheet
          title="Nota"
          theme={theme}
          onClose={() => {
            setPanel(null);
            setPendingNote(null);
          }}
        >
          <ReadingNoteComposer
            quote={pendingNote.quote}
            draft={comments.quoteDraft}
            error={comments.error}
            pending={comments.pending}
            panelBackground={theme.background}
            foreground={theme.foreground}
            muted={theme.muted}
            onDraftChange={comments.onQuoteDraftChange}
            onClose={() => {
              setPanel(null);
              setPendingNote(null);
            }}
            onSubmit={() =>
              comments.onSubmitQuote(pendingNote, () => {
                setPendingNote(null);
                setPanel(null);
              })
            }
          />
        </ReadingSheet>
      ) : null}

      {panel === "inspect" && openNote ? (
        <ReadingSheet
          title="Nota"
          theme={theme}
          onClose={() => {
            setPanel(null);
            setOpenNoteId(null);
          }}
        >
          <ul>
            <ReadingNoteCard comment={openNote} muted={theme.muted} />
          </ul>
        </ReadingSheet>
      ) : null}
    </div>
  );
}

function ReadingSettingsSheet({
  prefs,
  theme,
  onClose,
  onChange,
  onOpenNotes,
}: {
  prefs: ReadingPreferences;
  theme: ReturnType<typeof getReadingTheme>;
  onClose: () => void;
  onChange: (patch: Partial<ReadingPreferences>) => void;
  onOpenNotes: () => void;
}) {
  return (
    <ReadingSheet title="Temas e ajustes" theme={theme} onClose={onClose}>
      <button
        type="button"
        onClick={onOpenNotes}
        className="mb-4 flex h-12 w-full items-center justify-between rounded-2xl px-4 text-sm font-medium"
        style={{ backgroundColor: theme.background }}
      >
        Notas
        <MessageCircle className="size-4 opacity-60" strokeWidth={1.6} />
      </button>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Diminuir texto"
          disabled={prefs.fontStep <= 0}
          onClick={() => onChange({ fontStep: clampFontStep(prefs.fontStep - 1) })}
          className="flex h-11 flex-1 items-center justify-center rounded-xl disabled:opacity-30"
          style={{ backgroundColor: theme.background, color: theme.foreground }}
        >
          <span className="text-[15px] italic">A</span>
        </button>
        <button
          type="button"
          aria-label="Aumentar texto"
          disabled={prefs.fontStep >= READING_FONT_STEPS.length - 1}
          onClick={() => onChange({ fontStep: clampFontStep(prefs.fontStep + 1) })}
          className="flex h-11 flex-1 items-center justify-center rounded-xl disabled:opacity-30"
          style={{ backgroundColor: theme.background, color: theme.foreground }}
        >
          <span className="text-[22px] italic">A</span>
        </button>
        <button
          type="button"
          aria-label={prefs.justify ? "Alinhar à esquerda" : "Justificar texto"}
          aria-pressed={prefs.justify}
          onClick={() => onChange({ justify: !prefs.justify })}
          className="flex size-11 items-center justify-center rounded-xl"
          style={{ backgroundColor: theme.background, color: theme.foreground }}
        >
          {prefs.justify ? (
            <AlignJustify className="size-4" strokeWidth={1.6} />
          ) : (
            <AlignLeft className="size-4" strokeWidth={1.6} />
          )}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {READING_THEMES.map((item) => {
          const selected = prefs.theme === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange({ theme: item.id as ReadingThemeId })}
              aria-pressed={selected}
              className="flex flex-col overflow-hidden rounded-2xl text-left ring-offset-2"
              style={{
                backgroundColor: item.background,
                color: item.foreground,
                boxShadow: selected
                  ? `0 0 0 2px ${theme.foreground}`
                  : `0 0 0 1px ${theme.foreground}18`,
              }}
            >
              <span
                className="flex h-16 items-center justify-center text-[28px] italic"
                style={{ fontFamily: readingFontFamily() }}
              >
                Aa
              </span>
              <span
                className="px-2 pt-1 pb-2 text-center text-[11px]"
                style={{ color: item.muted }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </ReadingSheet>
  );
}

function ReadingSheet({
  title,
  theme,
  onClose,
  children,
}: {
  title: string;
  theme: ReturnType<typeof getReadingTheme>;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Fechar painel"
        className="min-h-0 flex-1 bg-black/25"
        onClick={onClose}
      />
      <div
        className="max-h-[min(78dvh,36rem)] overflow-y-auto rounded-t-3xl px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(0,0,0,0.18)]"
        style={{ backgroundColor: theme.panel, color: theme.foreground }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase" style={{ color: theme.muted }}>
              Degustação
            </p>
            <h2 className="mt-1 text-lg font-medium tracking-tight">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Fechar ${title.toLowerCase()}`}
            className="inline-flex size-9 items-center justify-center rounded-full"
            style={{ backgroundColor: `${theme.foreground}12` }}
          >
            <X className="size-4" strokeWidth={1.6} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function BookFlourish({ color }: { color: string }) {
  return (
    <div className="my-7 flex justify-center" aria-hidden>
      <svg width="72" height="14" viewBox="0 0 72 14" fill="none">
        <path
          d="M4 8c6-6 12 6 18 0s12 6 18 0 12 6 18 0 8-4 10-4"
          stroke={color}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <circle cx="36" cy="7" r="1.4" fill={color} />
      </svg>
    </div>
  );
}

function DesktopTastingDialog({
  titleId,
  title,
  subtitle,
  authorId,
  authorName,
  authorImage,
  saved,
  chapterId,
  chapter,
  loading,
  error,
  onClose,
  comments,
}: ReaderViewProps & { authorImage: string | null }) {
  return (
    <div
      className="fixed inset-0 z-50 hidden items-center justify-center bg-ink/30 p-4 backdrop-blur-sm md:flex"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[min(90dvh,52rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/50 bg-[#f7f4ec] shadow-2xl shadow-black/20"
      >
        <div className="flex items-start gap-3 border-b border-ink/10 px-6 py-5 sm:px-8">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Disponível para degustação
            </p>
            {authorId && authorName ? (
              <div className="mt-3 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <AuthorLink
                    authorId={authorId}
                    name={authorName}
                    image={authorImage}
                    size="md"
                  />
                </div>
                <LibrarySaveButton chapterId={chapterId} saved={saved} />
              </div>
            ) : null}
            <h2
              id={titleId}
              className="mt-3 text-2xl font-medium tracking-tight text-ink"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-sm text-ink/65">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar degustação"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-ink"
          >
            <X className="size-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-ink/50">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : error ? (
            <p className="text-sm text-ink/70">{error}</p>
          ) : chapter ? (
            <>
              <article className="space-y-4 text-[17px] leading-8 text-ink/90">
                {chapter.paragraphs.map((paragraph, index) =>
                  paragraph === "* * *" ? (
                    <p
                      key={`${index}-break`}
                      className="py-2 text-center tracking-[0.4em] text-ink/40"
                    >
                      * * *
                    </p>
                  ) : (
                    <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>
                  ),
                )}
              </article>
              <TastingRating
                chapterId={chapterId}
                title={title}
                authorName={authorName}
                initialScore={chapter.rating}
              />
              <TastingComments
                fieldId="tasting-comment-desktop"
                scope="general"
                {...comments}
              />
            </>
          ) : null}
        </div>

        {chapter ? (
          <p className="border-t border-ink/10 px-6 py-3 text-center text-[11px] tracking-wide text-ink/45 uppercase sm:px-8">
            {chapter.wordCount.toLocaleString("pt-BR")}{" "}
            {chapter.wordCount === 1 ? "palavra" : "palavras"}
            {chapter.truncated
              ? ` · primeiras ${MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras`
              : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}

type CommentsProps = {
  comments: TastingComment[];
  draft: string;
  quoteDraft: string;
  error?: string;
  pending: boolean;
  onDraftChange: (value: string) => void;
  onQuoteDraftChange: (value: string) => void;
  onSubmit: () => void;
  onSubmitQuote: (quote: QuoteAnchor, onDone: () => void) => void;
};

type ReaderViewProps = {
  titleId: string;
  title: string;
  subtitle: string;
  authorId?: string;
  authorName?: string;
  saved: boolean;
  chapterId: string;
  chapter: TastingChapter | null;
  loading: boolean;
  error?: string;
  onClose: () => void;
  comments: CommentsProps;
};

function TastingComments({
  comments,
  draft,
  error,
  pending,
  onDraftChange,
  onSubmit,
  fieldId,
  scope = "general",
}: CommentsProps & { fieldId: string; scope?: "general" | "passages" }) {
  const items =
    scope === "passages"
      ? comments.filter((comment) => Boolean(comment.quote))
      : comments.filter((comment) => !comment.quote);
  const isPassages = scope === "passages";

  return (
    <section
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      className="mt-8 border-t border-current/10 pt-6 md:mt-10 md:border-ink/10"
    >
      <p className="text-[11px] font-medium tracking-[0.2em] text-current/45 uppercase md:text-ink/45">
        {isPassages ? "Notas de trecho" : "Comentário geral"}
      </p>
      {isPassages ? null : (
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <label className="sr-only" htmlFor={fieldId}>
            Escrever comentário geral sobre a obra
          </label>
          <textarea
            id={fieldId}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            rows={3}
            maxLength={280}
            placeholder="Escreva um comentário geral sobre a obra"
            className="w-full rounded-2xl border border-current/10 bg-white/40 px-4 py-3 text-sm outline-none placeholder:text-current/40 focus:border-current/25 md:border-white/50 md:bg-white/70 md:text-ink md:placeholder:text-ink/40 md:focus:border-ink/25 md:focus:ring-1 md:focus:ring-ink/15"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            {error ? (
              <p className="text-sm text-rose-700">{error}</p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-10 items-center justify-center rounded-2xl border border-current/10 bg-white/50 px-4 text-sm font-medium transition disabled:opacity-50 md:border-white/50 md:bg-white/70 md:text-ink md:hover:bg-white"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : "Comentar"}
            </button>
          </div>
        </form>
      )}
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-current/60 md:text-ink/60">
          {isPassages
            ? "Selecione um trecho na leitura para deixar uma nota."
            : "Ainda não há comentários gerais nesta obra."}
        </p>
      ) : (
        <ul className="mt-5 space-y-5">
          {items.map((comment) => (
            <ReadingNoteCard
              key={comment.id}
              comment={comment}
              muted="currentColor"
            />
          ))}
        </ul>
      )}
    </section>
  );
}

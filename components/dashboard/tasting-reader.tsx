"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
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
  ShoppingCart,
  Store,
  X,
} from "lucide-react";
import {
  ReadingNoteCard,
  ReadingNoteComposer,
  tastingCommentFieldClass,
} from "@/components/dashboard/reading-note";
import {
  TastingKindleStage,
  type KindleProgress,
} from "@/components/dashboard/tasting-kindle";
import { TastingRating } from "@/components/dashboard/tasting-rating";
import { AuthorShopModal } from "@/components/shop/author-shop-modal";
import { AuthorLink } from "@/components/dashboard/author-link";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { LibrarySaveButton } from "@/components/dashboard/library-save-button";
import { authorProfileHref } from "@/lib/authors/paths";
import { takeShopReturn } from "@/lib/shop/return";
import {
  MAX_TASTING_FINAL_COMMENT,
  MAX_TASTING_WORDS,
} from "@/lib/tasting/constants";
import {
  clampFontStep,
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
import { type QuoteAnchor } from "@/lib/tasting/highlights";
import type {
  TastingChapter,
  TastingComment,
  TastingListItem,
} from "@/lib/tasting/types";
import { markTastingOpenedInSession } from "@/lib/tasting/opened-session";
import {
  deleteTastingComment,
  editTastingComment,
  getTastingChapter,
  postTastingComment,
} from "@/src/actions/tasting";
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
      if (result.chapter) markTastingOpenedInSession(chapterId);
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

  async function editComment(commentId: string, body: string) {
    const result = await editTastingComment(commentId, body);
    if (result.ok) {
      setComments((current) =>
        current.map((item) =>
          item.id === commentId ? { ...item, body: result.body } : item,
        ),
      );
    }
    return result;
  }

  async function removeComment(commentId: string) {
    const result = await deleteTastingComment(commentId);
    if (result.ok) {
      setComments((current) => current.filter((item) => item.id !== commentId));
    }
    return result;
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
    onEditComment: editComment,
    onDeleteComment: removeComment,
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
  const commentsAnchor = `${titleId}-comments`;
  const [prefs, setPrefs] = useState<ReadingPreferences>(
    DEFAULT_READING_PREFERENCES,
  );
  const [prefsReady, setPrefsReady] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [panel, setPanel] = useState<ReaderPanel>(null);
  const [page, setPage] = useState(0);
  const [pager, setPager] = useState<KindleProgress>({
    page: 0,
    total: 1,
    ratio: 0,
  });
  const [pendingNote, setPendingNote] = useState<QuoteAnchor | null>(null);
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [jumpToken, setJumpToken] = useState(0);
  const restoreShop = useAuthorShopRestore(authorId, false);

  useEffect(() => {
    setPrefs(loadReadingPreferences());
    setPrefsReady(true);
  }, []);

  useEffect(() => {
    if (!restoreShop) return;
    setPanel("cart");
  }, [restoreShop]);

  useEffect(() => {
    if (!prefsReady) return;
    saveReadingPreferences(prefs);
  }, [prefs, prefsReady]);

  useEffect(() => {
    setPage(0);
  }, [chapterId]);

  useEffect(() => {
    if (jumpToken === 0) return;
    if (pager.page < pager.total - 1) return;
    document.getElementById(commentsAnchor)?.scrollIntoView({ block: "start" });
  }, [jumpToken, pager.page, pager.total, commentsAnchor]);

  const theme = getReadingTheme(prefs.theme);
  const type = READING_FONT_STEPS[prefs.fontStep] ?? READING_FONT_STEPS[1];
  const commentCount = comments.comments.length;
  const ownMarks = comments.comments.filter((item) => item.own);

  function updatePrefs(patch: Partial<ReadingPreferences>) {
    setPrefs((current) => ({ ...current, ...patch }));
  }

  function showAllComments() {
    setPanel(null);
    setChrome(true);
    setPage(Math.max(0, pager.total - 1));
    setJumpToken((value) => value + 1);
  }

  const openNote = comments.comments.find((item) => item.id === openNoteId);

  useEffect(() => {
    if (panel === "inspect" && !openNote) {
      setPanel(null);
      setOpenNoteId(null);
    }
  }, [openNote, panel]);

  const highlightColor = theme.dark
    ? "rgba(212, 180, 74, 0.38)"
    : "rgba(243, 214, 123, 0.72)";
  const selectionColor = theme.dark
    ? "rgba(128, 168, 255, 0.42)"
    : "rgba(64, 112, 214, 0.28)";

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
                width: `${Math.round(pager.ratio * 100)}%`,
                backgroundColor: theme.foreground,
              }}
            />
          </div>
          <p className="text-[11px] tracking-wide" style={{ color: theme.muted }}>
            {Math.round(pager.ratio * 100)}%
          </p>
        </div>
        <HeaderCommentButton
          count={commentCount}
          badgeBackground={theme.foreground}
          badgeColor={theme.background}
          onClick={() => setPanel("mine")}
        />
        <HeaderCartButton dark={theme.dark} onClick={() => setPanel("cart")} />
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

      {loading ? (
        <div className="flex min-h-0 flex-1 items-center justify-center opacity-50">
          <Loader2 className="size-5 animate-spin" />
        </div>
      ) : error ? (
        <p className="px-8 pt-28 text-center text-base" style={{ color: theme.muted }}>
          {error}
        </p>
      ) : chapter ? (
        <TastingKindleStage
          key={chapterId}
          className="px-0 pt-[calc(4.75rem+env(safe-area-inset-top))] pb-[calc(2.75rem+env(safe-area-inset-bottom))]"
          paragraphs={chapter.paragraphs}
          formatting={chapter.formatting}
          comments={ownMarks}
          openingKey={`${title}\n${subtitle}\n${authorName ?? ""}`}
          renderOpening={(labelled) => (
            <ReaderOpening
              titleId={labelled ? titleId : undefined}
              title={title}
              subtitle={subtitle}
              authorId={authorId}
              authorName={authorName}
              muted={theme.muted}
            />
          )}
          ending={
            <ReadingEnding
              anchorId={commentsAnchor}
              fieldId="tasting-comment-mobile"
              chapterId={chapterId}
              title={title}
              authorName={authorName}
              truncated={chapter.truncated}
              rating={chapter.rating}
              compactRating
              comments={comments}
            />
          }
          fontFamily={readingFontFamily()}
          fontSize={type.size}
          lineHeight={type.leading}
          fontWeight={prefs.theme === "bold" ? 500 : 400}
          justify={prefs.justify}
          muted={theme.muted}
          highlightColor={highlightColor}
          selectionColor={selectionColor}
          page={page}
          suspended={panel !== null}
          onPageChange={setPage}
          onProgress={setPager}
          onToggleChrome={() => {
            if (panel) {
              setPanel(null);
              return;
            }
            setChrome((value) => !value);
          }}
          onOpenHighlight={(id) => {
            setOpenNoteId(id);
            setPanel("inspect");
          }}
          onComposeNote={(anchor) => {
            setPendingNote(anchor);
            comments.onQuoteDraftChange("");
            setChrome(false);
            setPanel("compose");
          }}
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

      <ReaderUtilitySheets
        panel={panel}
        theme={theme}
        comments={comments}
        title={title}
        authorId={authorId}
        authorName={authorName}
        initialShopOpen={restoreShop}
        pendingNote={pendingNote}
        openNote={openNote}
        fieldId="tasting-note-mobile"
        onShowAll={showAllComments}
        onClose={() => {
          setPanel(null);
          setPendingNote(null);
          setOpenNoteId(null);
        }}
      />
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
  const commentsAnchor = `${titleId}-comments`;
  const paper = getReadingTheme("paper");
  const [panel, setPanel] = useState<ReaderPanel>(null);
  const [page, setPage] = useState(0);
  const [pager, setPager] = useState<KindleProgress>({
    page: 0,
    total: 1,
    ratio: 0,
  });
  const [pendingNote, setPendingNote] = useState<QuoteAnchor | null>(null);
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [jumpToken, setJumpToken] = useState(0);
  const restoreShop = useAuthorShopRestore(authorId, true);
  const commentCount = comments.comments.length;
  const ownMarks = comments.comments.filter((item) => item.own);
  const openNote = comments.comments.find((item) => item.id === openNoteId);

  useEffect(() => {
    if (panel === "inspect" && !openNote) {
      setPanel(null);
      setOpenNoteId(null);
    }
  }, [openNote, panel]);

  useEffect(() => {
    setPage(0);
    setPanel(null);
  }, [chapterId]);

  useEffect(() => {
    if (!restoreShop) return;
    setPanel("cart");
  }, [restoreShop]);

  useEffect(() => {
    if (jumpToken === 0) return;
    if (pager.page < pager.total - 1) return;
    document.getElementById(commentsAnchor)?.scrollIntoView({ block: "start" });
  }, [jumpToken, pager.page, pager.total, commentsAnchor]);

  function showAllComments() {
    setPanel(null);
    setPage(Math.max(0, pager.total - 1));
    setJumpToken((value) => value + 1);
  }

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
        className="relative flex h-[min(90dvh,52rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/50 bg-[#f7f4ec] shadow-2xl shadow-black/20"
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
          <div className="flex shrink-0 items-center">
            <HeaderCommentButton
              count={commentCount}
              badgeBackground="#1c1c1e"
              badgeColor="#f7f4ec"
              onClick={() => setPanel("mine")}
            />
            <HeaderCartButton
              dark={false}
              onClick={() => setPanel("cart")}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar degustação"
              className="ml-1 inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/70 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white hover:text-ink"
            >
              <X className="size-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-ink/50">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : error ? (
          <p className="px-8 py-10 text-sm text-ink/70">{error}</p>
        ) : chapter ? (
          <TastingKindleStage
            key={chapterId}
            className="px-0 pt-6 pb-10"
            paragraphs={chapter.paragraphs}
            formatting={chapter.formatting}
            comments={ownMarks}
            ending={
              <ReadingEnding
                anchorId={commentsAnchor}
                fieldId="tasting-comment-desktop"
                chapterId={chapterId}
                title={title}
                authorName={authorName}
                truncated={chapter.truncated}
                rating={chapter.rating}
                comments={comments}
              />
            }
            fontFamily={readingFontFamily()}
            fontSize="1.125rem"
            lineHeight={1.75}
            fontWeight={400}
            justify
            muted="rgba(59, 52, 41, 0.62)"
            highlightColor="rgba(243, 214, 123, 0.72)"
            selectionColor="rgba(64, 112, 214, 0.28)"
            page={page}
            suspended={panel !== null}
            onPageChange={setPage}
            onProgress={setPager}
            onOpenHighlight={(id) => {
              setOpenNoteId(id);
              setPanel("inspect");
            }}
            onComposeNote={(anchor) => {
              setPendingNote(anchor);
              comments.onQuoteDraftChange("");
              setPanel("compose");
            }}
          />
        ) : null}

        <ReaderUtilitySheets
          panel={panel}
          theme={paper}
          comments={comments}
          title={title}
          authorId={authorId}
          authorName={authorName}
          initialShopOpen={restoreShop}
          pendingNote={pendingNote}
          openNote={openNote}
          fieldId="tasting-note-desktop"
          onShowAll={showAllComments}
          onClose={() => {
            setPanel(null);
            setPendingNote(null);
            setOpenNoteId(null);
          }}
        />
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
  onEditComment: (
    commentId: string,
    body: string,
  ) => Promise<{ ok: true; body: string } | { ok: false; error: string }>;
  onDeleteComment: (
    commentId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
};

type ReaderPanel =
  | "settings"
  | "notes"
  | "compose"
  | "inspect"
  | "mine"
  | "cart"
  | null;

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
  onEditComment,
  onDeleteComment,
  fieldId,
  anchorId,
  scope = "general",
  prominent = false,
  plain = false,
  onShowAll,
}: CommentsProps & {
  fieldId: string;
  anchorId?: string;
  scope?: "general" | "passages" | "all" | "mine";
  prominent?: boolean;
  plain?: boolean;
  onShowAll?: () => void;
}) {
  const items =
    scope === "passages"
      ? comments.filter((comment) => Boolean(comment.quote))
      : scope === "mine"
        ? comments.filter((comment) => comment.own)
        : scope === "all"
          ? comments
          : comments.filter((comment) => !comment.quote);
  const showForm = scope === "general" || scope === "all";
  const heading =
    scope === "passages"
      ? "Notas de trecho"
      : scope === "mine"
        ? null
        : scope === "all"
          ? "Comentários"
          : "Comentário geral";
  const empty =
    scope === "passages"
      ? "Selecione um trecho na leitura para deixar um comentário."
      : scope === "mine"
        ? "Você ainda não comentou este texto."
        : "Ainda não há comentários nesta degustação.";

  return (
    <section
      id={anchorId}
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      className={cn(
        !plain && "mt-8 border-t border-current/10 pt-6 md:mt-10 md:border-ink/10",
      )}
    >
      {heading ? (
        <p className="text-[11px] font-medium tracking-[0.2em] text-current/45 uppercase md:text-ink/45">
          {heading}
        </p>
      ) : null}
      {showForm ? (
        <form
          className={heading ? "mt-3" : undefined}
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
            rows={4}
            maxLength={MAX_TASTING_FINAL_COMMENT}
            placeholder="Escreva um comentário geral sobre a obra"
            className={tastingCommentFieldClass}
            style={{ userSelect: "text", WebkitUserSelect: "text" }}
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
      ) : null}
      {items.length === 0 ? (
        <p
          className={cn(
            "text-current/60 md:text-ink/60",
            prominent ? "mt-4 text-lg" : "mt-4 text-sm",
          )}
        >
          {empty}
        </p>
      ) : (
        <ul className="mt-5 space-y-5">
          {items.map((comment) => (
            <ReadingNoteCard
              key={comment.id}
              comment={comment}
              muted="currentColor"
              prominent={prominent}
              onSave={
                comment.own
                  ? (body) => onEditComment(comment.id, body)
                  : undefined
              }
              onDelete={
                comment.own ? () => onDeleteComment(comment.id) : undefined
              }
            />
          ))}
        </ul>
      )}
      {onShowAll ? (
        <button
          type="button"
          onClick={onShowAll}
          className="mt-6 flex h-12 w-full items-center justify-center rounded-2xl border border-current/15 text-base font-medium"
        >
          Ver todos os comentários
        </button>
      ) : null}
    </section>
  );
}

function ReaderOpening({
  titleId,
  title,
  subtitle,
  authorId,
  authorName,
  muted,
}: {
  titleId?: string;
  title: string;
  subtitle: string;
  authorId?: string;
  authorName?: string;
  muted: string;
}) {
  return (
    <>
      <h1
        id={titleId}
        className="text-center text-[1.65rem] leading-snug font-normal italic"
      >
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-2 text-center text-sm italic" style={{ color: muted }}>
          {subtitle}
        </p>
      ) : null}
      {authorId && authorName ? (
        <Link
          href={authorProfileHref(authorId)}
          aria-label={`Perfil de ${authorName}, autor`}
          className="mx-auto mt-3 flex w-fit items-center gap-1.5 text-[13px] tracking-wide underline-offset-4 hover:underline"
          style={{ color: muted }}
        >
          {authorName}
          <AuthorMark userId={authorId} />
        </Link>
      ) : null}
      <BookFlourish color={muted} />
    </>
  );
}

function ReadingEnding({
  anchorId,
  fieldId,
  chapterId,
  title,
  authorName,
  truncated,
  rating,
  compactRating = false,
  comments,
}: {
  anchorId: string;
  fieldId: string;
  chapterId: string;
  title: string;
  authorName?: string;
  truncated: boolean;
  rating: TastingChapter["rating"];
  compactRating?: boolean;
  comments: CommentsProps;
}) {
  return (
    <>
      {truncated ? (
        <p className="pt-2 text-center text-sm italic">
          Primeiras {MAX_TASTING_WORDS.toLocaleString("pt-BR")} palavras.
        </p>
      ) : null}
      <TastingRating
        chapterId={chapterId}
        title={title}
        authorName={authorName}
        initialScore={rating}
        compact={compactRating}
      />
      <TastingComments
        fieldId={fieldId}
        anchorId={anchorId}
        scope="all"
        prominent
        {...comments}
      />
    </>
  );
}

function HeaderCommentButton({
  count,
  badgeBackground,
  badgeColor,
  onClick,
}: {
  count: number;
  badgeBackground: string;
  badgeColor: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Seus comentários"
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full"
    >
      <MessageCircle className="size-5" strokeWidth={1.6} />
      {count > 0 ? (
        <span
          className="absolute top-1.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold"
          style={{ backgroundColor: badgeBackground, color: badgeColor }}
        >
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </button>
  );
}

function HeaderCartButton({
  dark,
  onClick,
}: {
  dark: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Loja do autor"
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full"
      style={
        dark
          ? {
            backgroundColor: "rgba(227, 197, 107, 0.22)",
            color: "#f6e2a8",
            boxShadow: "inset 0 0 0 1px rgba(243, 212, 138, 0.65)",
          }
          : {
            backgroundColor: "#f3e2b0",
            color: "#6f4e12",
            boxShadow: "inset 0 0 0 1px rgba(176, 132, 46, 0.5)",
          }
      }
    >
      <ShoppingCart className="size-5" strokeWidth={1.7} />
    </button>
  );
}

function useAuthorShopRestore(authorId: string | undefined, desktop: boolean) {
  const [restoreShop, setRestoreShop] = useState(false);

  useEffect(() => {
    if (!authorId) return;
    const media = window.matchMedia("(min-width: 768px)");
    if (media.matches !== desktop) return;
    if (!takeShopReturn(authorId)) return;
    setRestoreShop(true);
  }, [authorId, desktop]);

  return restoreShop;
}

function CartShopSheet({
  theme,
  title,
  authorId,
  authorName,
  initialShopOpen = false,
  onClose,
}: {
  theme: ReturnType<typeof getReadingTheme>;
  title: string;
  authorId?: string;
  authorName?: string;
  initialShopOpen?: boolean;
  onClose: () => void;
}) {
  const [shopOpen, setShopOpen] = useState(initialShopOpen);

  return (
    <>
      <ReadingSheet title="A obra" theme={theme} onClose={onClose}>
        <p className="text-lg leading-snug">{title}</p>
        <p className="mt-4 text-base leading-7" style={{ color: theme.foreground }}>
          Esta degustação mostra um trecho da obra.
        </p>
        <p className="mt-3 text-base leading-7" style={{ color: theme.muted }}>
          Para ler o livro completo, ou conhecer outros títulos deste autor, abra a loja.
        </p>
        <button
          type="button"
          onClick={() => setShopOpen(true)}
          disabled={!authorId}
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-medium disabled:opacity-50"
          style={{ backgroundColor: "#e7c56b", color: "#3b2a0a" }}
        >
          <Store className="size-4" strokeWidth={1.7} />
          Ver Loja do Autor
        </button>
      </ReadingSheet>
      {shopOpen && authorId ? (
        <AuthorShopModal
          authorId={authorId}
          authorName={authorName}
          onClose={() => setShopOpen(false)}
        />
      ) : null}
    </>
  );
}

function ReaderUtilitySheets({
  panel,
  theme,
  comments,
  title,
  authorId,
  authorName,
  initialShopOpen = false,
  pendingNote,
  openNote,
  fieldId,
  onShowAll,
  onClose,
}: {
  panel: ReaderPanel;
  theme: ReturnType<typeof getReadingTheme>;
  comments: CommentsProps;
  title: string;
  authorId?: string;
  authorName?: string;
  initialShopOpen?: boolean;
  pendingNote: QuoteAnchor | null;
  openNote?: TastingComment;
  fieldId: string;
  onShowAll: () => void;
  onClose: () => void;
}) {
  const consumedRestore = useRef(false);
  const openFromReturn = initialShopOpen && !consumedRestore.current;

  useEffect(() => {
    if (panel === "cart" && initialShopOpen) consumedRestore.current = true;
  }, [initialShopOpen, panel]);

  if (panel === "mine") {
    return (
      <ReadingSheet title="Seus comentários" theme={theme} onClose={onClose}>
        <TastingComments
          fieldId={fieldId}
          scope="mine"
          plain
          onShowAll={onShowAll}
          {...comments}
        />
      </ReadingSheet>
    );
  }

  if (panel === "cart") {
    return (
      <CartShopSheet
        theme={theme}
        title={title}
        authorId={authorId}
        authorName={authorName}
        initialShopOpen={openFromReturn}
        onClose={onClose}
      />
    );
  }

  if (panel === "compose" && pendingNote) {
    return (
      <ReadingSheet title="Comentário" theme={theme} onClose={onClose}>
        <ReadingNoteComposer
          quote={pendingNote.quote}
          draft={comments.quoteDraft}
          error={comments.error}
          pending={comments.pending}
          foreground={theme.foreground}
          muted={theme.muted}
          onDraftChange={comments.onQuoteDraftChange}
          onClose={onClose}
          onSubmit={() => comments.onSubmitQuote(pendingNote, onClose)}
        />
      </ReadingSheet>
    );
  }

  if (panel === "inspect" && openNote) {
    return (
      <ReadingSheet title="Comentário" theme={theme} onClose={onClose}>
        <ul>
          <ReadingNoteCard
            comment={openNote}
            muted={theme.muted}
            onSave={
              openNote.own
                ? (body) => comments.onEditComment(openNote.id, body)
                : undefined
            }
            onDelete={
              openNote.own
                ? () => comments.onDeleteComment(openNote.id)
                : undefined
            }
          />
        </ul>
      </ReadingSheet>
    );
  }

  return null;
}

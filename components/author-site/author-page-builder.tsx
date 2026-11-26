"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Globe,
  LayoutTemplate,
  Loader2,
  Pencil,
} from "lucide-react";
import { AuthorShareButton } from "@/components/author-site/author-share-button";
import { AuthorSiteTemplatePicker } from "@/components/author-site/template-picker";
import { AuthorSiteView } from "@/components/author-site/author-site-view";
import {
  AUTHOR_SITE_TEXT_COLORS,
  AUTHOR_SITE_THEMES,
  createDefaultAuthorPage,
  type AuthorPageData,
  type AuthorSiteTemplateId,
  type AuthorSiteTextColorId,
} from "@/lib/author-site/page-data";
import {
  loadAuthorSiteDraft,
  readStoredAuthorSiteDraft,
  saveAuthorSiteDraft,
  selectAuthorSiteTemplate,
} from "@/lib/author-site/draft";
import { authorSiteHref } from "@/lib/author-site/paths";
import { SITE_ORIGIN } from "@/lib/site";
import type { ReaderComment } from "@/lib/author-site/reader-comments";
import { authorSiteDisplayName } from "@/lib/author-site/portrait";
import { compressAuthorPageImages } from "@/lib/author-site/compress-site-image";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import { publishAuthorSite } from "@/src/actions/author-site";
import { cn } from "@/lib/utils";

export function AuthorPageBuilder({
  userId,
  authorName,
  authorImage,
  publishedSlug,
  publishedPage,
  comments,
}: {
  userId: string;
  authorName: string;
  authorImage: string | null;
  publishedSlug: string | null;
  publishedPage: AuthorPageData | null;
  comments: ReaderComment[];
}) {
  const [pageData, setPageData] = useState<AuthorPageData | null>(null);
  const [view, setView] = useState<"picker" | "editor">("picker");
  const [isEditing, setIsEditing] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [slug, setSlug] = useState(publishedSlug);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.add("scroll-smooth");
    return () => {
      document.documentElement.classList.remove("scroll-smooth");
    };
  }, []);

  useEffect(() => {
    const stored = readStoredAuthorSiteDraft(userId);
    const initial =
      stored ??
      publishedPage ??
      createDefaultAuthorPage(authorName, authorImage);
    setPageData(
      stored
        ? loadAuthorSiteDraft(userId, authorName, authorImage)
        : initial,
    );
    if (stored || publishedPage) {
      setView("editor");
    }
  }, [authorImage, authorName, publishedPage, userId]);

  useEffect(() => {
    if (!pageData) return;
    saveAuthorSiteDraft(userId, pageData);
  }, [pageData, userId]);

  const update = useCallback((patch: (current: AuthorPageData) => AuthorPageData) => {
    setPageData((current) => (current ? patch(current) : current));
    setSaved(false);
    setError(null);
  }, []);

  function handleSelectTemplate(id: AuthorSiteTemplateId) {
    setPageData((current) => {
      const base =
        current ??
        loadAuthorSiteDraft(userId, authorName, authorImage);
      return selectAuthorSiteTemplate(base, id, authorName, authorImage);
    });
    setView("editor");
    setIsEditing(true);
    setSaved(false);
    setError(null);
  }

  async function handlePublish() {
    if (!pageData || saving) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const optimized = await compressAuthorPageImages(pageData);
      setPageData(optimized);
      saveAuthorSiteDraft(userId, optimized);
      const result = await publishAuthorSite(optimized);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSlug(result.slug);
      setSaved(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Não foi possível publicar. Tente de novo.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!pageData) {
    return <AuthorSiteSkeleton />;
  }

  if (view === "picker") {
    return (
      <AuthorSiteTemplatePicker
        selectedId={pageData.templateId}
        onSelect={handleSelectTemplate}
        onBack={() => setView("editor")}
      />
    );
  }

  const publicHref = slug ? `${SITE_ORIGIN}${authorSiteHref(slug)}` : null;

  return (
    <div className="min-h-dvh">
      <AuthorToolbar
        editing={isEditing}
        saving={saving}
        saved={saved}
        publicHref={publicHref}
        authorName={authorSiteDisplayName(pageData)}
        error={error}
        onToggleEditing={() => setIsEditing((value) => !value)}
        onPublish={() => void handlePublish()}
        onChangeTemplate={() => setView("picker")}
      />
      <div className="pt-14">
        <AuthorSiteView
          data={pageData}
          isEditing={isEditing}
          onChange={update}
          comments={comments}
        />
      </div>
      {isEditing ? (
        <ThemeDock
          activeThemeId={pageData.theme.id}
          activeTextId={pageData.textColorId}
          onThemeChange={(id) =>
            update((current) => ({
              ...current,
              theme: AUTHOR_SITE_THEMES[id],
            }))
          }
          onTextChange={(id) =>
            update((current) => ({
              ...current,
              textColorId: id,
            }))
          }
        />
      ) : null}
    </div>
  );
}

function AuthorToolbar({
  editing,
  saving,
  saved,
  publicHref,
  authorName,
  error,
  onToggleEditing,
  onPublish,
  onChangeTemplate,
}: {
  editing: boolean;
  saving: boolean;
  saved: boolean;
  publicHref: string | null;
  authorName: string;
  error: string | null;
  onToggleEditing: () => void;
  onPublish: () => void;
  onChangeTemplate: () => void;
}) {
  return (
    <div className="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-2 border-b border-ink/10 bg-white/80 px-3 text-ink shadow-sm shadow-black/5 backdrop-blur-md sm:gap-3 sm:px-5">
      <Link
        href={ORIGINAIS_HREF}
        aria-label="Voltar aos originais"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 transition hover:bg-white hover:text-ink"
      >
        <ArrowLeft className="size-4" />
      </Link>
      <span className="hidden items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase sm:inline-flex">
        <Globe className="size-3.5" strokeWidth={1.6} />
        Meu Site
      </span>
      {publicHref ? (
        <Link
          href={publicHref}
          target="_blank"
          rel="noreferrer"
          title={publicHref}
          className="hidden min-w-0 items-center gap-1.5 truncate text-xs text-ink/55 transition hover:text-ink md:inline-flex"
        >
          <ExternalLink className="size-3 shrink-0" strokeWidth={1.6} />
          <span className="truncate">{publicHref}</span>
        </Link>
      ) : null}
      {error ? (
        <p className="hidden min-w-0 truncate text-xs text-red-700 sm:block">
          {error}
        </p>
      ) : null}
      <div className="ml-auto flex items-center gap-2">
        <AuthorShareButton
          href={publicHref}
          name={authorName}
          className="border-white/50 bg-white/50 text-ink hover:bg-white"
        />
        <button
          type="button"
          onClick={onChangeTemplate}
          className="inline-flex h-9 items-center gap-2 rounded-2xl border border-white/50 bg-white/50 px-3 text-sm font-medium text-ink transition hover:bg-white"
        >
          <LayoutTemplate className="size-3.5" strokeWidth={1.6} />
          <span className="hidden sm:inline">Modelos</span>
        </button>
        <button
          type="button"
          aria-pressed={editing}
          onClick={onToggleEditing}
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-2xl border px-3 text-sm font-medium transition",
            editing
              ? "border-ink/20 bg-ink text-paper shadow-sm shadow-black/10"
              : "border-white/50 bg-white/50 text-ink hover:bg-white",
          )}
        >
          <Pencil className="size-3.5" strokeWidth={1.6} />
          <span className="hidden sm:inline">Modo Edição</span>
        </button>
        {publicHref ? (
          <Link
            href={publicHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-2xl border border-white/50 bg-white/50 px-3 text-sm font-medium text-ink transition hover:bg-white md:hidden"
          >
            <ExternalLink className="size-3.5" strokeWidth={1.6} />
            Ver
          </Link>
        ) : null}
        <button
          type="button"
          onClick={onPublish}
          disabled={saving}
          className="inline-flex h-9 items-center gap-2 rounded-2xl bg-ink px-3.5 text-sm font-medium text-paper shadow-sm shadow-black/10 transition hover:opacity-90 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : saved ? (
            <Check className="size-3.5" strokeWidth={1.8} />
          ) : (
            <Globe className="size-3.5" strokeWidth={1.6} />
          )}
          <span className="hidden sm:inline">
            {saving ? "Publicando…" : saved ? "Publicado" : "Salvar e Publicar"}
          </span>
        </button>
      </div>
    </div>
  );
}

function ThemeDock({
  activeThemeId,
  activeTextId,
  onThemeChange,
  onTextChange,
}: {
  activeThemeId: keyof typeof AUTHOR_SITE_THEMES;
  activeTextId: AuthorSiteTextColorId;
  onThemeChange: (id: keyof typeof AUTHOR_SITE_THEMES) => void;
  onTextChange: (id: AuthorSiteTextColorId) => void;
}) {
  return (
    <div className="fixed right-4 bottom-4 z-50 rounded-3xl border border-white/50 bg-white/80 p-3 text-ink shadow-lg shadow-black/10 backdrop-blur-md sm:right-6 sm:bottom-6">
      <p className="px-1 text-[10px] font-medium tracking-[0.22em] uppercase opacity-55">
        Tema
      </p>
      <div className="mt-2 grid max-w-52 grid-cols-6 gap-1.5">
        {Object.values(AUTHOR_SITE_THEMES).map((theme) => {
          const active = theme.id === activeThemeId;
          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={active}
              aria-label={theme.label}
              title={theme.label}
              onClick={() => onThemeChange(theme.id)}
              className={cn(
                "flex size-7 items-center justify-center rounded-full border transition",
                active
                  ? "border-ink ring-2 ring-ink/30 ring-offset-2 ring-offset-white"
                  : "border-ink/15 hover:border-ink/40",
              )}
              style={{ backgroundColor: theme.background }}
            />
          );
        })}
      </div>
      <p className="mt-3 px-1 text-[10px] font-medium tracking-[0.22em] uppercase opacity-55">
        Texto
      </p>
      <div className="mt-2 grid max-w-52 grid-cols-6 gap-1.5">
        {Object.values(AUTHOR_SITE_TEXT_COLORS).map((ink) => {
          const active = ink.id === activeTextId;
          return (
            <button
              key={ink.id}
              type="button"
              aria-pressed={active}
              aria-label={ink.label}
              title={ink.label}
              onClick={() => onTextChange(ink.id)}
              className={cn(
                "flex size-7 items-center justify-center rounded-full border transition",
                active
                  ? "border-ink ring-2 ring-ink/30 ring-offset-2 ring-offset-white"
                  : "border-ink/15 hover:border-ink/40",
              )}
              style={{ backgroundColor: ink.hex }}
            />
          );
        })}
      </div>
    </div>
  );
}

function AuthorSiteSkeleton() {
  return (
    <div aria-busy aria-label="Carregando" className="min-h-dvh bg-paper">
      <div className="h-14 border-b border-black/10 bg-white/80" />
    </div>
  );
}

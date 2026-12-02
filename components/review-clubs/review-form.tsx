"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";
import { compressSiteImage } from "@/lib/author-site/compress-site-image";
import { REVIEW_CONTENT_MAX, REVIEW_TITLE_MAX } from "@/lib/review-clubs/limits";
import { reviewClubHref, reviewHref } from "@/lib/review-clubs/paths";
import type { ReviewCoverChange } from "@/lib/review-clubs/types";
import { createReview, deleteReview, updateReview } from "@/src/actions/review-clubs";

export function ReviewForm({
  mode,
  slug,
  reviewId,
  initial,
}: {
  mode: "create" | "edit";
  slug: string;
  reviewId?: string;
  initial?: { title: string; content: string; coverImage: string | null };
}) {
  const router = useRouter();
  const coverRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coverSrc = coverPreview ?? (coverRemoved ? null : initial?.coverImage ?? null);

  async function pickCover(file: File) {
    setError(null);
    try {
      const next = await compressSiteImage(file, "cover");
      setCoverPreview(next);
      setCoverRemoved(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível usar esta imagem.");
    }
  }

  function coverChange(): ReviewCoverChange {
    if (coverPreview) return { type: "replace", dataUrl: coverPreview };
    if (coverRemoved) return { type: "remove" };
    return { type: "keep" };
  }

  return (
    <form
      className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        const request =
          mode === "create"
            ? createReview(slug, { title, content, coverDataUrl: coverPreview })
            : updateReview(reviewId ?? "", { title, content, cover: coverChange() });
        void request.then((result) => {
          setPending(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          router.push(reviewHref(result.slug, result.reviewId));
          router.refresh();
        });
      }}
    >
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">Resenha</p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">
        {mode === "create" ? "Nova resenha" : "Editar resenha"}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink/65">
        Resenhas de até {REVIEW_CONTENT_MAX} caracteres.
      </p>

      <div className="mt-6">
        <p className="text-sm font-medium text-ink">Capa</p>
        <input
          ref={coverRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void pickCover(file);
          }}
        />
        {coverSrc ? (
          <div className="relative mt-2 overflow-hidden rounded-2xl bg-[#f6f1e6]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverSrc} alt="" className="max-h-80 w-full object-contain" />
            <button
              type="button"
              onClick={() => {
                setCoverPreview(null);
                setCoverRemoved(true);
              }}
              className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink"
              aria-label="Remover capa"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => coverRef.current?.click()}
            className="mt-2 flex min-h-80 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 bg-white/70 px-4 text-center text-sm text-ink/45"
          >
            <ImagePlus className="size-5" strokeWidth={1.6} />
            Escolher capa
          </button>
        )}
        {coverSrc ? (
          <button
            type="button"
            onClick={() => coverRef.current?.click()}
            className="mt-2 inline-flex items-center gap-2 text-sm text-ink/60"
          >
            <ImagePlus className="size-4" />
            Trocar capa
          </button>
        ) : null}
      </div>

      <label className="mt-6 block text-sm font-medium text-ink" htmlFor="review-title">
        Título
      </label>
      <input
        id="review-title"
        value={title}
        maxLength={REVIEW_TITLE_MAX}
        onChange={(event) => setTitle(event.target.value)}
        className="mt-2 h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-ink outline-none"
      />

      <label className="mt-5 block text-sm font-medium text-ink" htmlFor="review-content">
        Resenha
      </label>
      <textarea
        id="review-content"
        value={content}
        maxLength={REVIEW_CONTENT_MAX}
        rows={12}
        onChange={(event) => setContent(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
      />
      <p className="mt-1 text-xs text-ink/40">
        {content.length}/{REVIEW_CONTENT_MAX}
      </p>

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}

      <button
        type="submit"
        disabled={pending || title.trim().length < 2 || content.trim().length < 1}
        className="mt-5 inline-flex h-12 items-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : mode === "create" ? "Publicar resenha" : "Salvar"}
      </button>

      {mode === "edit" && reviewId ? (
        <div className="mt-8 border-t border-ink/10 pt-5">
          {confirmDelete ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setPending(true);
                  setError(null);
                  void deleteReview(reviewId).then((result) => {
                    setPending(false);
                    if (!result.ok) {
                      setError(result.error);
                      return;
                    }
                    router.push(reviewClubHref(slug));
                    router.refresh();
                  });
                }}
                className="inline-flex h-11 items-center rounded-2xl bg-red-700 px-4 text-sm font-medium text-white disabled:opacity-40"
              >
                Confirmar exclusão
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="inline-flex h-11 items-center rounded-2xl px-4 text-sm text-ink"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm text-red-700">
              Apagar resenha
            </button>
          )}
        </div>
      ) : null}
    </form>
  );
}

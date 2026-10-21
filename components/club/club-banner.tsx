"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { compressSiteImage } from "@/lib/author-site/compress-site-image";
import { CLUB_CAPTION_MAX } from "@/lib/club/limits";
import { clubBannerSrc } from "@/lib/club/paths";
import { saveAuthorClubCover } from "@/src/actions/club";
import { cn } from "@/lib/utils";

export type ClubBannerState = {
  caption: string;
  hasCover: boolean;
  coverUpdatedAt: string | null;
};

export function ClubBanner({
  authorId,
  isOwner,
  caption,
  hasCover,
  coverUpdatedAt,
  onSaved,
}: ClubBannerState & {
  authorId: string;
  isOwner: boolean;
  onSaved: (next: ClubBannerState) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const captionRef = useRef<HTMLTextAreaElement>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(caption);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savedSrc =
    hasCover && coverUpdatedAt && !removeCover
      ? clubBannerSrc(authorId, coverUpdatedAt)
      : null;
  const src = preview ?? savedSrc;

  useEffect(() => {
    if (!editing || !src) return;
    captionRef.current?.focus();
  }, [editing, src]);

  function openEditor() {
    setDraft(caption);
    setPreview(null);
    setRemoveCover(false);
    setError(null);
    setEditing(true);
  }

  function closeEditor() {
    setEditing(false);
    setDraft(caption);
    setPreview(null);
    setRemoveCover(false);
    setError(null);
  }

  async function pickFile(file: File) {
    setError(null);
    try {
      const next = await compressSiteImage(file, "cover");
      setPreview(next);
      setRemoveCover(false);
      setEditing(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível usar esta imagem.");
    }
  }

  async function save() {
    setPending(true);
    setError(null);
    const cover = preview
      ? { type: "replace" as const, dataUrl: preview }
      : removeCover
        ? { type: "remove" as const }
        : { type: "keep" as const };
    const result = await saveAuthorClubCover(draft, cover);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSaved({
      caption: result.caption,
      hasCover: result.hasCover,
      coverUpdatedAt: result.coverUpdatedAt,
    });
    setEditing(false);
    setPreview(null);
    setRemoveCover(false);
  }

  if (!isOwner && !src) return null;

  return (
    <section className={cn("md:mb-8", src || editing ? "mb-1" : "mb-0")}>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void pickFile(file);
        }}
      />

      {src ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={draft.trim() || caption.trim() || "Capa do clube"}
            className="aspect-[2/1] w-full object-cover md:rounded-[28px]"
          />
          {isOwner && editing ? (
            <button
              type="button"
              aria-label="Remover capa"
              onClick={() => {
                setPreview(null);
                setRemoveCover(true);
              }}
              className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink"
            >
              <X className="size-4" />
            </button>
          ) : null}
          {isOwner && !editing ? (
            <button
              type="button"
              onClick={openEditor}
              className="absolute top-3 right-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-ink"
            >
              Editar capa
            </button>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mx-4 flex aspect-[2/1] w-[calc(100%-2rem)] flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed border-ink/20 bg-white/50 text-sm text-ink/60 md:mx-0 md:w-full"
        >
          <ImagePlus className="size-5" />
          Imagem de capa
        </button>
      )}

      {src && editing ? (
        <textarea
          ref={captionRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
          rows={2}
          maxLength={CLUB_CAPTION_MAX}
          placeholder="Escreva a legenda"
          aria-label="Legenda da capa"
          className="w-full resize-none bg-transparent px-4 pt-3 text-[15px] leading-6 text-ink outline-none placeholder:text-ink/35 md:px-1 md:text-[17px] md:leading-7"
        />
      ) : null}

      {src && !editing && caption.trim() ? (
        <p className="px-4 pt-3 text-[15px] leading-6 text-ink md:px-1 md:text-[17px] md:leading-7">
          {caption}
        </p>
      ) : null}

      {editing ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-4 md:px-0">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 text-sm text-ink/60"
          >
            <ImagePlus className="size-4" />
            {src ? "Trocar imagem" : "Escolher imagem"}
          </button>
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "text-xs tabular-nums",
                draft.length > CLUB_CAPTION_MAX ? "text-red-700" : "text-ink/40",
              )}
            >
              {draft.length}/{CLUB_CAPTION_MAX}
            </span>
            <button type="button" onClick={closeEditor} className="text-sm text-ink/55">
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={pending || (!src && !removeCover) || draft.length > CLUB_CAPTION_MAX}
              className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-sm font-medium text-paper disabled:opacity-40"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : "Salvar"}
            </button>
          </div>
        </div>
      ) : null}

      {error ? <p className="px-4 pt-2 text-sm text-red-700 md:px-0">{error}</p> : null}
    </section>
  );
}

"use client";

import { useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";
import { compressSiteImage } from "@/lib/author-site/compress-site-image";
import { RESENHAS_HREF } from "@/lib/dashboard/section";
import {
  REVIEW_CLUB_CREATE_LIMIT,
  REVIEW_CLUB_DESCRIPTION_MAX,
  REVIEW_CLUB_NAME_MAX,
} from "@/lib/review-clubs/limits";
import { reviewClubHref } from "@/lib/review-clubs/paths";
import type { ReviewCoverChange } from "@/lib/review-clubs/types";
import { createReviewClub, deleteReviewClub, updateReviewClub } from "@/src/actions/review-clubs";

export function ReviewClubForm({
  mode,
  slug,
  initial,
}: {
  mode: "create" | "edit";
  slug?: string;
  initial?: {
    name: string;
    description: string;
    coverImage: string | null;
    avatarImage: string | null;
  };
}) {
  const router = useRouter();
  const coverRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coverSrc = coverPreview ?? (coverRemoved ? null : initial?.coverImage ?? null);
  const avatarSrc = avatarPreview ?? (avatarRemoved ? null : initial?.avatarImage ?? null);

  async function pick(
    file: File,
    preset: "cover" | "thumb",
    setPreview: (value: string) => void,
    setRemoved: (value: boolean) => void,
  ) {
    setError(null);
    try {
      const next = await compressSiteImage(file, preset);
      setPreview(next);
      setRemoved(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível usar esta imagem.");
    }
  }

  function imageChange(preview: string | null, removed: boolean): ReviewCoverChange {
    if (preview) return { type: "replace", dataUrl: preview };
    if (removed) return { type: "remove" };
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
            ? createReviewClub({
                name,
                description,
                coverDataUrl: coverPreview,
                avatarDataUrl: avatarPreview,
              })
            : updateReviewClub(slug ?? "", {
                name,
                description,
                cover: imageChange(coverPreview, coverRemoved),
                avatar: imageChange(avatarPreview, avatarRemoved),
              });
        void request.then((result) => {
          setPending(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          router.push(reviewClubHref(result.slug));
          router.refresh();
        });
      }}
    >
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        Clube de resenhas
      </p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">
        {mode === "create" ? "Criar clube" : "Editar clube"}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink/65">
        {mode === "create"
          ? `Dê um nome ao clube. Você entra como criador e pode abrir até ${REVIEW_CLUB_CREATE_LIMIT} clubes. As resenhas, depois, não têm limite.`
          : "O endereço do clube permanece o mesmo. A capa e o avatar podem ser trocados."}
      </p>

      <ImageSlot
        label="Capa"
        inputRef={coverRef}
        src={coverSrc}
        wide
        onPick={(file) => pick(file, "cover", setCoverPreview, setCoverRemoved)}
        onRemove={() => {
          setCoverPreview(null);
          setCoverRemoved(true);
        }}
      />
      <ImageSlot
        label="Avatar"
        inputRef={avatarRef}
        src={avatarSrc}
        onPick={(file) => pick(file, "thumb", setAvatarPreview, setAvatarRemoved)}
        onRemove={() => {
          setAvatarPreview(null);
          setAvatarRemoved(true);
        }}
      />

      <label className="mt-6 block text-sm font-medium text-ink" htmlFor="review-club-name">
        Nome
      </label>
      <input
        id="review-club-name"
        value={name}
        maxLength={REVIEW_CLUB_NAME_MAX}
        onChange={(event) => setName(event.target.value)}
        className="mt-2 h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-ink outline-none"
      />

      <label className="mt-5 block text-sm font-medium text-ink" htmlFor="review-club-description">
        Descrição
      </label>
      <textarea
        id="review-club-description"
        value={description}
        maxLength={REVIEW_CLUB_DESCRIPTION_MAX}
        rows={4}
        onChange={(event) => setDescription(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm text-ink outline-none"
      />
      <p className="mt-1 text-xs text-ink/40">
        {description.trim().length}/{REVIEW_CLUB_DESCRIPTION_MAX}
      </p>

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}

      <button
        type="submit"
        disabled={pending || name.trim().length < 2}
        className="mt-5 inline-flex h-12 items-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : mode === "create" ? (
          "Criar clube"
        ) : (
          "Salvar"
        )}
      </button>

      {mode === "edit" && slug ? (
        <div className="mt-8 border-t border-ink/10 pt-5">
          {confirmDelete ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setPending(true);
                  setError(null);
                  void deleteReviewClub(slug).then((result) => {
                    setPending(false);
                    if (!result.ok) {
                      setError(result.error);
                      return;
                    }
                    router.push(RESENHAS_HREF);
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
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-sm text-red-700"
            >
              Apagar clube
            </button>
          )}
        </div>
      ) : null}
    </form>
  );
}

function ImageSlot({
  label,
  inputRef,
  src,
  wide,
  onPick,
  onRemove,
}: {
  label: string;
  inputRef: RefObject<HTMLInputElement | null>;
  src: string | null;
  wide?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  return (
    <div className="mt-6">
      <p className="text-sm font-medium text-ink">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onPick(file);
        }}
      />
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={
            wide
              ? "relative h-28 w-full overflow-hidden rounded-2xl border border-dashed border-ink/20 bg-white/70 sm:h-36"
              : "relative size-16 overflow-hidden rounded-full border border-dashed border-ink/20 bg-white/70"
          }
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-ink/40">
              <ImagePlus className="size-5" strokeWidth={1.6} />
            </span>
          )}
        </button>
        {src ? (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex size-8 items-center justify-center rounded-full border border-ink/10 text-ink"
            aria-label={`Remover ${label.toLowerCase()}`}
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

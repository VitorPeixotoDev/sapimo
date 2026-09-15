"use client";

import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { BookOpen, Loader2, PenLine, Pencil, X } from "lucide-react";
import { AuthorSearch } from "@/components/onboarding/author-search";
import { compressAvatar } from "@/lib/avatar/compress";
import { AVATAR_ACCEPT } from "@/lib/avatar/constants";
import type { AuthUser } from "@/lib/auth/types";
import type { LiteraryPreferences } from "@/lib/onboarding";
import {
  GENRE_OPTIONS,
  MAX_AUTHORS,
  MIN_AUTHORS,
  MIN_GENRES,
  PROSE_OPTIONS,
  ROLE_OPTIONS,
} from "@/lib/onboarding/options";
import { cn } from "@/lib/utils";
import {
  updateProfile,
  type ProfileState,
} from "@/src/actions/profile";

const ROLE_ICONS = {
  reader: BookOpen,
  author: PenLine,
} as const;

const initialState: ProfileState = {};

export function ProfileEditor({
  user,
  preferences,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
}) {
  const [open, setOpen] = useState(false);
  const label = user.name || user.email || "Conta";
  const role = ROLE_OPTIONS.find(
    (option) => option.value === preferences.primaryRole,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Editar perfil de ${label}`}
        className="group flex w-full cursor-pointer items-start gap-4 p-6 text-left transition hover:bg-white/30 sm:p-7"
      >
        <span className="relative size-14 shrink-0">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt=""
              referrerPolicy="no-referrer"
              className="size-14 rounded-full border border-white/60 object-cover shadow-sm shadow-black/5"
            />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full border border-white/60 bg-white/50 text-lg font-medium text-ink shadow-sm shadow-black/5">
              {label.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/55 text-paper opacity-0 shadow-sm shadow-black/5 transition md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
            <Pencil className="size-4" strokeWidth={1.6} />
          </span>
          <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border border-white/70 bg-ink text-paper shadow-sm shadow-black/10 md:hidden">
            <Pencil className="size-2.5" strokeWidth={2} />
          </span>
        </span>

        <span className="min-w-0 pt-0.5">
          <span className="block text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            SAPIMO
          </span>
          <span className="mt-1 block truncate text-base font-medium tracking-tight text-ink">
            {label}
          </span>
          {user.email && user.name ? (
            <span className="mt-0.5 block truncate text-sm text-ink/55">
              {user.email}
            </span>
          ) : null}
          {role ? (
            <span className="mt-3 inline-flex rounded-full border border-white/50 bg-white/50 px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-ink/70 uppercase shadow-sm shadow-black/5 backdrop-blur-md">
              {role.kicker}
            </span>
          ) : null}
        </span>
      </button>

      {open ? (
        <ProfileEditorOverlay
          user={user}
          preferences={preferences}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function ProfileEditorOverlay({
  user,
  preferences,
  onClose,
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  onClose: () => void;
}) {
  const router = useRouter();
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [name, setName] = useState(user.name ?? "");
  const [preview, setPreview] = useState(user.image ?? "");
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [avatarBytes, setAvatarBytes] = useState<number>();
  const [primaryRole, setPrimaryRole] = useState(preferences.primaryRole);
  const [proseStyle, setProseStyle] = useState(preferences.proseStyle);
  const [genres, setGenres] = useState(preferences.favoriteGenres);
  const [authors, setAuthors] = useState(preferences.favoriteAuthors);
  const [stepError, setStepError] = useState<string>();
  const [state, formAction, pending] = useActionState(
    updateProfile,
    initialState,
  );

  const error = stepError ?? state.error;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    nameRef.current?.focus();

    const dialog = formRef.current;
    if (!dialog) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || !dialog) return;

      const focusable = [
        ...dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((element) => element.tabIndex !== -1);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    dialog.addEventListener("keydown", onKeyDown);
    return () => dialog.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, pending]);

  useEffect(() => {
    if (!state.ok) return;
    onClose();
    router.refresh();
  }, [onClose, router, state.ok]);

  function toggleGenre(label: string) {
    setStepError(undefined);
    setGenres((current) =>
      current.includes(label)
        ? current.filter((item) => item !== label)
        : [...current, label],
    );
  }

  function validate() {
    if (!name.trim()) {
      setStepError("Informe como você quer ser chamado.");
      return false;
    }

    if (!primaryRole) {
      setStepError("Escolha como você quer usar a Sapimo.");
      return false;
    }

    if (genres.length < MIN_GENRES) {
      setStepError("Selecione pelo menos 3 opções.");
      return false;
    }

    if (!proseStyle) {
      setStepError("Escolha o ritmo de leitura que mais combina com você.");
      return false;
    }

    if (authors.length < MIN_AUTHORS || authors.length > MAX_AUTHORS) {
      setStepError("Selecione pelo menos 1 autor, no máximo 5.");
      return false;
    }

    setStepError(undefined);
    return true;
  }

  async function onAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setCompressing(true);
    setStepError(undefined);

    try {
      const compressed = await compressAvatar(file);
      const transfer = new DataTransfer();
      transfer.items.add(compressed);
      event.target.files = transfer.files;

      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      const url = URL.createObjectURL(compressed);
      previewUrlRef.current = url;
      setPreview(url);
      setRemoveAvatar(false);
      setAvatarBytes(compressed.size);
    } catch (caught) {
      event.target.value = "";
      setStepError(
        caught instanceof Error
          ? caught.message
          : "Não foi possível ler a foto.",
      );
    } finally {
      setCompressing(false);
    }
  }

  function onRemoveAvatar() {
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview("");
    setRemoveAvatar(true);
    setAvatarBytes(undefined);
    setStepError(undefined);
  }

  const overlay = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) {
          onClose();
        }
      }}
    >
      <form
        ref={formRef}
        action={formAction}
        onSubmit={(event) => {
          if (!validate()) {
            event.preventDefault();
          }
        }}
        aria-labelledby={titleId}
        aria-modal="true"
        role="dialog"
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/50 bg-white/70 shadow-xl shadow-black/10 backdrop-blur-lg"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 sm:px-8 sm:pt-8">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Perfil
            </p>
            <h2
              id={titleId}
              className="mt-2 text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]"
            >
              Editar o seu perfil
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
              Ajuste como você aparece na Sapimo e o que calibra a sua estante.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
            aria-label="Fechar"
          >
            <X className="size-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-6 sm:px-8">
          <input type="hidden" name="primaryRole" value={primaryRole} />
          <input type="hidden" name="proseStyle" value={proseStyle} />
          {genres.map((genre) => (
            <input
              key={genre}
              type="hidden"
              name="favoriteGenres"
              value={genre}
            />
          ))}
          {authors.map((author) => (
            <input
              key={author}
              type="hidden"
              name="favoriteAuthors"
              value={author}
            />
          ))}
          {removeAvatar ? (
            <input type="hidden" name="removeAvatar" value="1" />
          ) : null}

          <FieldGroup
            kicker="Foto"
            title="Como você quer aparecer na Sapimo?"
            subtitle="Recortamos um quadrado mínimo em WebP para ocupar o menor espaço possível."
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <span className="relative size-20 shrink-0">
                {preview && !removeAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={preview}
                    alt=""
                    className="size-20 rounded-full border border-white/60 object-cover shadow-sm shadow-black/5"
                  />
                ) : (
                  <span className="flex size-20 items-center justify-center rounded-full border border-white/60 bg-white/50 text-2xl font-medium text-ink shadow-sm shadow-black/5">
                    {(name || user.email || "C").slice(0, 1).toUpperCase()}
                  </span>
                )}
              </span>

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  ref={avatarInputRef}
                  type="file"
                  name="avatar"
                  accept={AVATAR_ACCEPT}
                  onChange={onAvatarChange}
                  className="sr-only"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={pending || compressing}
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-4 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
                  >
                    {compressing ? "Comprimindo…" : "Escolher foto"}
                  </button>
                  {(avatarBytes || user.image?.startsWith("/api/avatar/")) &&
                  !removeAvatar ? (
                    <button
                      type="button"
                      disabled={pending || compressing}
                      onClick={onRemoveAvatar}
                      className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-4 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
                    >
                      Remover
                    </button>
                  ) : null}
                </div>
                <p className="text-sm text-ink/55">
                  {avatarBytes
                    ? `${avatarBytes} bytes gravados após a compressão.`
                    : "A foto original não é guardada."}
                </p>
              </div>
            </div>
          </FieldGroup>

          <FieldGroup
            kicker="Nome"
            title="Como você quer ser chamado?"
            subtitle={
              user.email
                ? `O e-mail ${user.email} continua ligado à sua conta.`
                : "Esse nome aparece na sua barra lateral."
            }
          >
            <input
              ref={nameRef}
              type="text"
              name="name"
              value={name}
              maxLength={80}
              autoComplete="name"
              onChange={(event) => {
                setStepError(undefined);
                setName(event.target.value);
              }}
              className="h-14 w-full rounded-3xl border border-white/50 bg-white/50 px-4 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md outline-none placeholder:text-ink/45 focus:bg-white/70"
              placeholder="Seu nome"
            />
          </FieldGroup>

          <FieldGroup
            kicker="Uso"
            title="Como você quer usar a Sapimo hoje?"
            subtitle="O ambiente se adapta ao seu jeito de ler — e de escrever, se for o caso."
          >
            <div
              role="radiogroup"
              aria-label="Perfil de uso"
              className="grid gap-3 md:grid-cols-2"
            >
              {ROLE_OPTIONS.map((option) => {
                const selected = primaryRole === option.value;
                const Icon = ROLE_ICONS[option.value];

                return (
                  <label
                    key={option.value}
                    className={cn(
                      "flex cursor-pointer flex-col rounded-3xl border p-5 shadow-sm shadow-black/5 backdrop-blur-md transition",
                      selected
                        ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                        : "border-white/50 bg-white/50 hover:bg-white/70",
                    )}
                  >
                    <input
                      type="radio"
                      name="primaryRoleChoice"
                      value={option.value}
                      checked={selected}
                      onChange={() => {
                        setPrimaryRole(option.value);
                        setStepError(undefined);
                      }}
                      className="sr-only"
                    />
                    <Icon
                      className="pointer-events-none size-6 text-ink/70"
                      strokeWidth={1.4}
                    />
                    <span className="mt-4 text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                      {option.kicker}
                    </span>
                    <span className="mt-1.5 text-lg font-medium tracking-tight text-ink">
                      {option.title}
                    </span>
                    <span className="mt-2 text-sm leading-relaxed text-ink/70">
                      {option.description}
                    </span>
                    <span className="mt-5">
                      <span
                        className={cn(
                          "block h-1 w-10 rounded-full transition-colors",
                          selected ? "bg-ink" : "bg-ink/20",
                        )}
                      />
                    </span>
                  </label>
                );
              })}
            </div>
          </FieldGroup>

          <FieldGroup
            kicker="Gêneros"
            title="O que faz você esquecer de olhar a hora enquanto lê?"
            subtitle="Selecione pelo menos 3 opções."
          >
            <div className="flex flex-wrap gap-2.5">
              {GENRE_OPTIONS.map((genre) => {
                const selected = genres.includes(genre.label);

                return (
                  <button
                    key={genre.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGenre(genre.label)}
                    className={cn(
                      "inline-flex max-w-full items-center gap-2 rounded-full border px-4 py-2.5 text-left text-sm shadow-sm shadow-black/5 backdrop-blur-md transition",
                      selected
                        ? "border-ink/20 bg-ink text-paper"
                        : "border-white/50 bg-white/50 text-ink hover:bg-white/70",
                    )}
                  >
                    <span aria-hidden>{genre.emoji}</span>
                    <span className="min-w-0">
                      <span className="block leading-tight">{genre.label}</span>
                      {"hint" in genre && genre.hint ? (
                        <span
                          className={cn(
                            "block text-[11px] leading-tight",
                            selected ? "text-paper/70" : "text-ink/50",
                          )}
                        >
                          {genre.hint}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </FieldGroup>

          <FieldGroup
            kicker="Ritmo"
            title="Qual tipo de leitura combina mais com o seu ritmo?"
            subtitle="Isso ajuda a Sapimo a não misturar prosa densa com histórias genéricas."
          >
            <div role="radiogroup" aria-label="Estilo de prosa" className="grid gap-3">
              {PROSE_OPTIONS.map((option) => {
                const selected = proseStyle === option.value;

                return (
                  <label
                    key={option.value}
                    className={cn(
                      "flex cursor-pointer gap-4 rounded-3xl border px-5 py-4 shadow-sm shadow-black/5 backdrop-blur-md transition",
                      selected
                        ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                        : "border-white/50 bg-white/50 hover:bg-white/70",
                    )}
                  >
                    <input
                      type="radio"
                      name="proseStyleChoice"
                      value={option.value}
                      checked={selected}
                      onChange={() => {
                        setProseStyle(option.value);
                        setStepError(undefined);
                      }}
                      className="sr-only"
                    />
                    <span className="text-xl leading-none" aria-hidden>
                      {option.emoji}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-base font-medium tracking-tight text-ink">
                        {option.title}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-ink/70">
                        {option.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </FieldGroup>

          <FieldGroup
            kicker="Cabeceira"
            title="Quem são os seus autores de cabeceira?"
            subtitle="Selecione pelo menos 1 autor, no máximo 5. Isso calibra sua linha do tempo."
          >
            <AuthorSearch
              authors={authors}
              onAuthorsChange={(next) => {
                setStepError(undefined);
                setAuthors(next);
              }}
            />
          </FieldGroup>
        </div>

        {error ? (
          <p className="px-6 text-sm text-rose-600 sm:px-8" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-auto flex items-center gap-3 px-6 pt-4 pb-6 sm:px-8 sm:pb-8">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pending || compressing}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
          >
            {pending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Salvando…
              </span>
            ) : (
              "Salvar perfil"
            )}
          </button>
        </div>
      </form>
    </div>
  );

  return createPortal(overlay, document.body);
}

function FieldGroup({
  kicker,
  title,
  subtitle,
  children,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="pb-10 last:pb-28">
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        {kicker}
      </p>
      <h3 className="mt-2 max-w-xl text-lg font-medium tracking-tight text-ink">
        {title}
      </h3>
      <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink/65">
        {subtitle}
      </p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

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
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  Loader2,
  LogOut,
  PenLine,
  Pencil,
} from "lucide-react";
import { AuthorSearch } from "@/components/onboarding/author-search";
import { compressAvatar } from "@/lib/avatar/compress";
import { AVATAR_ACCEPT } from "@/lib/avatar/constants";
import { signOutToLogin } from "@/lib/auth/actions";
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
import {
  canonicalizeUsername,
  draftUsername,
  usernameError,
} from "@/lib/profile/username";
import { cn } from "@/lib/utils";
import {
  updateProfile,
  type ProfileState,
} from "@/src/actions/profile";

const ROLE_ICONS = {
  reader: BookOpen,
  author: PenLine,
} as const;

const PROFILE_SECTIONS = [
  { id: "foto", label: "Foto" },
  { id: "nome", label: "Nome" },
  { id: "usuario", label: "Usuário" },
  { id: "uso", label: "Uso" },
  { id: "generos", label: "Gêneros" },
  { id: "ritmo", label: "Ritmo" },
  { id: "cabeceira", label: "Cabeceira" },
] as const;

const initialState: ProfileState = {};

export function ProfileEditor({
  user,
  preferences,
  variant = "sidebar",
}: {
  user: AuthUser;
  preferences: LiteraryPreferences;
  variant?: "sidebar" | "avatar";
}) {
  const [open, setOpen] = useState(false);
  const label = user.name || user.email || "Conta";
  const role = ROLE_OPTIONS.find(
    (option) => option.value === preferences.primaryRole,
  );
  const compact = variant === "avatar";
  const avatarSize = compact ? "size-11" : "size-14";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Editar perfil de ${label}`}
        className={
          compact
            ? "group relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
            : "group flex w-full cursor-pointer items-start gap-4 p-6 text-left transition hover:bg-white/30 sm:p-7"
        }
      >
        <span className={cn("relative shrink-0", avatarSize)}>
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt=""
              referrerPolicy="no-referrer"
              className={cn(
                avatarSize,
                "rounded-full border border-white/60 object-cover shadow-sm shadow-black/5",
              )}
            />
          ) : (
            <span
              className={cn(
                avatarSize,
                "flex items-center justify-center rounded-full border border-white/60 bg-white/50 font-medium text-ink shadow-sm shadow-black/5",
                compact ? "text-sm" : "text-lg",
              )}
            >
              {label.slice(0, 1).toUpperCase()}
            </span>
          )}
          {compact ? null : (
            <>
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/55 text-paper opacity-0 shadow-sm shadow-black/5 transition md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
                <Pencil className="size-4" strokeWidth={1.6} />
              </span>
              <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border border-white/70 bg-ink text-paper shadow-sm shadow-black/10 md:hidden">
                <Pencil className="size-2.5" strokeWidth={2} />
              </span>
            </>
          )}
        </span>

        {compact ? null : (
          <span className="min-w-0 pt-0.5">
            <span className="flex h-6 w-full max-w-32 items-center overflow-hidden md:h-[18px] md:max-w-[96px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/Sapimo._logo_header.png"
                alt=""
                draggable={false}
                className="h-auto w-full"
              />
            </span>
            <span className="mt-1 block truncate text-base font-medium tracking-tight text-ink">
              {label}
            </span>
            {user.username ? (
              <span className="mt-0.5 block truncate text-sm text-ink/55">
                @{user.username}
              </span>
            ) : user.email && user.name ? (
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
        )}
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
  const usernameRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [name, setName] = useState(user.name ?? "");
  const [username, setUsername] = useState(user.username ?? "");
  const [preview, setPreview] = useState(user.image ?? "");
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [avatarBytes, setAvatarBytes] = useState<number>();
  const [primaryRole, setPrimaryRole] = useState(preferences.primaryRole);
  const [proseStyle, setProseStyle] = useState(preferences.proseStyle);
  const [genres, setGenres] = useState(preferences.favoriteGenres);
  const [authors, setAuthors] = useState(preferences.favoriteAuthors);
  const [stepError, setStepError] = useState<string>();
  const [leaving, setLeaving] = useState(false);
  const [activeSection, setActiveSection] = useState<
    (typeof PROFILE_SECTIONS)[number]["id"]
  >("foto");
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
    if (window.matchMedia("(min-width: 768px)").matches) {
      nameRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    const dialog = formRef.current;
    if (!dialog || leaving) return;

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
  }, [leaving]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || pending) return;
      if (leaving) {
        setLeaving(false);
        return;
      }
      onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [leaving, onClose, pending]);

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

    const invalidUsername = usernameError(canonicalizeUsername(username));
    if (invalidUsername) {
      setStepError(invalidUsername);
      usernameRef.current?.focus();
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

  function scrollToSection(id: (typeof PROFILE_SECTIONS)[number]["id"]) {
    setActiveSection(id);
    document
      .getElementById(`perfil-${id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const overlay = (
    <div className="fixed inset-0 z-50 flex flex-col bg-linear-to-br from-paper via-paper to-ink/20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 left-[16%] size-80 rounded-full bg-ink/10 blur-3xl" />
        <div className="absolute -bottom-20 right-[10%] size-96 rounded-full bg-white/70 blur-3xl" />
        <div className="absolute top-1/3 right-1/3 size-64 rounded-full bg-ink/10 blur-3xl" />
      </div>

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
        className="relative z-10 flex h-full min-h-0 w-full flex-col overflow-hidden bg-white/40 backdrop-blur-lg md:flex-row"
        inert={leaving ? true : undefined}
      >
        <h2 id={titleId} className="sr-only">
          Editar o seu perfil
        </h2>
        <MobileProfileChrome
          sections={PROFILE_SECTIONS}
          activeSection={activeSection}
          pending={pending}
          onClose={onClose}
          onSection={scrollToSection}
        />

        <aside className="hidden h-full w-44 shrink-0 flex-col border-r border-white/40 sm:w-64 md:flex">
          <div className="border-b border-white/40 px-4 py-5 sm:px-6 sm:py-6">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              aria-label="Voltar"
              className="inline-flex size-10 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
            >
              <ArrowLeft className="size-4" strokeWidth={1.6} />
            </button>
            <p className="mt-4 truncate text-base font-medium tracking-tight text-ink">
              {name || user.email || "Conta"}
            </p>
            {username ? (
              <p className="mt-1 truncate text-sm text-ink/55">@{username.replace(/_+$/g, "")}</p>
            ) : null}
            <p className="mt-1 text-sm leading-relaxed text-ink/55">
              Edição da sua conta
            </p>
          </div>
          <nav
            aria-label="Seções do perfil"
            className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4 sm:px-4"
          >
            {PROFILE_SECTIONS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  aria-current={active ? "location" : undefined}
                  className={cn(
                    "rounded-2xl px-3 py-2.5 text-left text-sm transition",
                    active
                      ? "bg-white/80 font-medium text-ink ring-1 ring-ink/15"
                      : "text-ink/65 hover:bg-white/50 hover:text-ink",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="mt-auto border-t border-white/40 p-3 sm:p-4">
            <button
              type="button"
              onClick={() => setLeaving(true)}
              disabled={pending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-3 text-sm font-medium text-ink/60 transition hover:bg-white/40 hover:text-ink disabled:opacity-50"
            >
              <LogOut className="size-4" strokeWidth={1.5} />
              Sair da Sapimo
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="hidden shrink-0 items-start gap-4 border-b border-white/40 px-6 py-5 sm:px-10 sm:py-6 md:flex">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Perfil
            </p>
            <h2
              className="mt-2 text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]"
            >
              Editar o seu perfil
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
              Ajuste como você aparece na Sapimo e o que calibra a sua estante.
            </p>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col px-4 py-6 sm:px-10 md:px-6 md:py-8">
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
            <input
              ref={avatarInputRef}
              type="file"
              name="avatar"
              accept={AVATAR_ACCEPT}
              onChange={onAvatarChange}
              className="sr-only"
            />

          <div id="perfil-foto" className="scroll-mt-6">
          <MobileProfileIdentity
            name={name}
            username={username}
            email={user.email}
            preview={preview}
            removeAvatar={removeAvatar}
            roleLabel={
              ROLE_OPTIONS.find((option) => option.value === primaryRole)
                ?.kicker
            }
            compressing={compressing}
            pending={pending}
            avatarBytes={avatarBytes}
            hasStoredAvatar={Boolean(user.image?.startsWith("/api/avatar/"))}
            onPick={() => avatarInputRef.current?.click()}
            onRemove={onRemoveAvatar}
          />

          <FieldGroup
            kicker="Foto"
            title="Como você quer aparecer na Sapimo?"
            subtitle="Recortamos um quadrado mínimo em WebP para ocupar o menor espaço possível."
            className="max-md:hidden"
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
          </div>

          <FieldGroup
            id="perfil-nome"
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
            id="perfil-usuario"
            kicker="Usuário"
            title="Qual é o seu nome de usuário?"
            subtitle="Único na Sapimo. Outras pessoas encontram você por ele na busca, com ou sem @."
          >
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-ink/45">
                @
              </span>
              <input
                ref={usernameRef}
                type="text"
                name="username"
                value={username}
                maxLength={30}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                onChange={(event) => {
                  setStepError(undefined);
                  setUsername(draftUsername(event.target.value));
                }}
                className="h-14 w-full rounded-3xl border border-white/50 bg-white/50 pr-4 pl-9 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md outline-none placeholder:text-ink/45 focus:bg-white/70"
                placeholder="seu_usuario"
              />
            </div>
          </FieldGroup>

          <FieldGroup
            id="perfil-uso"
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
            id="perfil-generos"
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
            id="perfil-ritmo"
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
            id="perfil-cabeceira"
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

          <button
            type="button"
            onClick={() => setLeaving(true)}
            disabled={pending}
            className="mb-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-medium text-ink/55 transition hover:bg-white/40 hover:text-ink disabled:opacity-50 md:hidden"
          >
            <LogOut className="size-4" strokeWidth={1.5} />
            Sair da Sapimo
          </button>
          </div>
        </div>

        {error ? (
          <p className="px-4 text-sm text-rose-600 sm:px-10" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-white/40 bg-white/70 px-4 py-3 backdrop-blur-lg max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-10 sm:py-5 md:bg-transparent md:px-6 md:backdrop-blur-none">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="hidden h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50 md:inline-flex"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pending || compressing}
            className="inline-flex h-12 min-w-0 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50 md:min-w-40 md:flex-none"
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
        </div>
      </form>

      {leaving ? (
        <SignOutConfirm
          onCancel={() => setLeaving(false)}
          disabled={pending}
        />
      ) : null}
    </div>
  );

  return createPortal(overlay, document.body);
}

function MobileProfileChrome({
  sections,
  activeSection,
  pending,
  onClose,
  onSection,
}: {
  sections: typeof PROFILE_SECTIONS;
  activeSection: (typeof PROFILE_SECTIONS)[number]["id"];
  pending: boolean;
  onClose: () => void;
  onSection: (id: (typeof PROFILE_SECTIONS)[number]["id"]) => void;
}) {
  return (
    <header className="shrink-0 border-b border-white/40 bg-white/45 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-lg md:hidden">
      <div className="flex items-center gap-1 px-2 pb-2">
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Voltar"
          className="inline-flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-white/50 disabled:opacity-50"
        >
          <ChevronLeft className="size-6" strokeWidth={1.6} />
        </button>
        <div className="min-w-0 flex-1 pr-11 text-center">
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Conta
          </p>
          <h2 className="text-base font-medium tracking-tight text-ink">
            Editar perfil
          </h2>
        </div>
      </div>
      <nav
        aria-label="Seções do perfil"
        className="flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-none"
      >
        {sections.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSection(item.id)}
              aria-current={active ? "location" : undefined}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-[13px] font-medium tracking-tight transition",
                active
                  ? "bg-ink text-paper"
                  : "border border-white/50 bg-white/60 text-ink/70",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

function MobileProfileIdentity({
  name,
  username,
  email,
  preview,
  removeAvatar,
  roleLabel,
  compressing,
  pending,
  avatarBytes,
  hasStoredAvatar,
  onPick,
  onRemove,
}: {
  name: string;
  username: string;
  email?: string | null;
  preview: string;
  removeAvatar: boolean;
  roleLabel?: string;
  compressing: boolean;
  pending: boolean;
  avatarBytes?: number;
  hasStoredAvatar: boolean;
  onPick: () => void;
  onRemove: () => void;
}) {
  const initial = (name || email || "C").slice(0, 1).toUpperCase();
  const showRemove = (avatarBytes || hasStoredAvatar) && !removeAvatar;

  return (
    <div className="mb-8 flex flex-col items-center pt-2 pb-2 md:hidden">
      <button
        type="button"
        onClick={onPick}
        disabled={pending || compressing}
        aria-label="Escolher foto de perfil"
        className="relative size-24 disabled:opacity-50"
      >
        {preview && !removeAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            className="size-24 rounded-full border border-white/60 object-cover shadow-sm shadow-black/5"
          />
        ) : (
          <span className="flex size-24 items-center justify-center rounded-full border border-white/60 bg-white/50 text-3xl font-medium text-ink shadow-sm shadow-black/5">
            {initial}
          </span>
        )}
        <span className="absolute -right-0.5 -bottom-0.5 flex size-8 items-center justify-center rounded-full border border-white/70 bg-ink text-paper shadow-sm shadow-black/10">
          <Pencil className="size-3.5" strokeWidth={2} />
        </span>
      </button>
      <p className="mt-4 max-w-full truncate text-lg font-medium tracking-tight text-ink">
        {name || email || "Conta"}
      </p>
      {username ? (
        <p className="mt-0.5 max-w-full truncate text-sm text-ink/55">
          @{username.replace(/_+$/g, "")}
        </p>
      ) : null}
      {email && name ? (
        <p className="mt-0.5 max-w-full truncate text-sm text-ink/55">{email}</p>
      ) : null}
      {roleLabel ? (
        <span className="mt-3 inline-flex rounded-full border border-white/50 bg-white/50 px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-ink/70 uppercase shadow-sm shadow-black/5 backdrop-blur-md">
          {roleLabel}
        </span>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          disabled={pending || compressing}
          onClick={onPick}
          className="inline-flex h-10 items-center justify-center rounded-full border border-white/50 bg-white/60 px-4 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition disabled:opacity-50"
        >
          {compressing ? "Comprimindo…" : "Escolher foto"}
        </button>
        {showRemove ? (
          <button
            type="button"
            disabled={pending || compressing}
            onClick={onRemove}
            className="inline-flex h-10 items-center justify-center rounded-full border border-white/50 bg-white/60 px-4 text-sm font-medium text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition disabled:opacity-50"
          >
            Remover
          </button>
        ) : null}
      </div>
    </div>
  );
}

function SignOutConfirm({
  onCancel,
  disabled,
}: {
  onCancel: () => void;
  disabled: boolean;
}) {
  const titleId = useId();

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-ink/30 p-0 backdrop-blur-sm md:items-center md:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !disabled) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full rounded-t-3xl border border-white/50 bg-white/90 p-6 shadow-xl shadow-black/10 backdrop-blur-lg max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-md md:rounded-3xl md:p-7"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Conta
        </p>
        <h3
          id={titleId}
          className="mt-2 text-2xl font-medium tracking-tight text-ink"
        >
          Sair da Sapimo?
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          Você precisa entrar de novo para voltar aos seus originais e à
          biblioteca.
        </p>
        <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onCancel}
            disabled={disabled}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
          >
            Continuar aqui
          </button>
          <form action={signOutToLogin} className="min-w-0 sm:flex-1">
            <button
              type="submit"
              disabled={disabled}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
            >
              <LogOut className="size-4" strokeWidth={1.5} />
              Sair
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function FieldGroup({
  id,
  kicker,
  title,
  subtitle,
  className,
  children,
}: {
  id?: string;
  kicker: string;
  title: string;
  subtitle: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("scroll-mt-6 pb-10 last:pb-16", className)}>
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

"use client";

import { useId, useState, type ReactNode } from "react";
import { Check, Copy, ImagePlus, Loader2, Plus, X } from "lucide-react";
import { PlatformMark } from "@/components/shop/platform-mark";
import { SynopsisField } from "@/components/shop/synopsis-field";
import { compressSiteImage } from "@/lib/author-site/compress-site-image";
import {
  SHOP_CHANNEL_GROUPS,
  SHOP_CHANNEL_OPTIONS,
  autographCheckoutUrl,
  autographMessage,
  formatBrl,
  formatWhatsapp,
  normalizeWhatsapp,
  parseBrlToCents,
  type ShopChannelKind,
  type ShopLinkKind,
} from "@/lib/shop/channels";
import { shopCoverSrc } from "@/lib/shop/paths";
import type { ShopBook, ShopBookInput, ShopChannelInput } from "@/lib/shop/types";
import { saveOwnedShopBook } from "@/src/actions/shop";
import { cn } from "@/lib/utils";

type DraftChannel =
  | { kind: ShopLinkKind; url: string }
  | { kind: "autografado"; whatsapp: string; price: string };

type Draft = {
  id: string | null;
  title: string;
  subtitle: string;
  synopsis: string;
  pages: string;
  isbn: string;
  price: string;
  hasCover: boolean;
  updatedAt: string | null;
  coverDataUrl: string | null;
  coverRemoved: boolean;
  channels: DraftChannel[];
};

export function BookForm({
  book,
  onCancel,
  onSaved,
}: {
  book: ShopBook | null;
  onCancel: () => void;
  onSaved: (book: ShopBook) => void;
}) {
  const formId = useId();
  const [draft, setDraft] = useState<Draft>(() => toDraft(book));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const used = new Set(draft.channels.map((channel) => channel.kind));
  const remaining = SHOP_CHANNEL_OPTIONS.filter((option) => !used.has(option.kind));
  const coverSrc =
    draft.coverDataUrl ??
    (!draft.coverRemoved && draft.hasCover && draft.id && draft.updatedAt
      ? shopCoverSrc(draft.id, draft.updatedAt)
      : null);

  async function onCover(file: File | undefined) {
    if (!file) return;
    setCompressing(true);
    setError(null);
    setSaved(false);
    try {
      const dataUrl = await compressSiteImage(file, "cover");
      setDraft((current) => ({
        ...current,
        coverDataUrl: dataUrl,
        coverRemoved: false,
      }));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível usar esta imagem.",
      );
    } finally {
      setCompressing(false);
    }
  }

  async function onSubmit() {
    setPending(true);
    setError(null);
    setSaved(false);
    const result = await saveOwnedShopBook(toInput(draft));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDraft(toDraft(result.book));
    setSaved(true);
    onSaved(result.book);
  }

  return (
    <form
      className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            Loja do Autor
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">
            {draft.id ? "Editar livro" : "Novo livro"}
          </h1>
          <button
            type="button"
            onClick={onCancel}
            className="mt-3 text-sm font-medium text-ink/60 transition hover:text-ink"
          >
            Voltar aos livros
          </button>
        </div>
        <button
          type="submit"
          disabled={pending || compressing}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          Salvar livro
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-[11rem_minmax(0,1fr)]">
        <CoverField
          inputId={`${formId}-cover`}
          src={coverSrc}
          compressing={compressing}
          onPick={(file) => void onCover(file)}
          onRemove={() =>
            setDraft((current) => ({
              ...current,
              coverDataUrl: null,
              coverRemoved: true,
            }))
          }
        />
        <div className="flex flex-col gap-4">
          <Field label="Título" htmlFor={`${formId}-title`}>
            <input
              id={`${formId}-title`}
              value={draft.title}
              maxLength={160}
              required
              onChange={(event) =>
                setDraft((current) => ({ ...current, title: event.target.value }))
              }
              className={inputClass}
              placeholder="Nome do livro"
            />
          </Field>
          <Field label="Subtítulo" htmlFor={`${formId}-subtitle`} optional>
            <input
              id={`${formId}-subtitle`}
              value={draft.subtitle}
              maxLength={180}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  subtitle: event.target.value,
                }))
              }
              className={inputClass}
              placeholder="Se houver"
            />
          </Field>
        </div>
      </div>

      <Field label="Sinopse comercial" htmlFor={`${formId}-synopsis`}>
        <SynopsisField
          id={`${formId}-synopsis`}
          value={draft.synopsis}
          onChange={(synopsis) =>
            setDraft((current) => ({ ...current, synopsis }))
          }
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor do livro" htmlFor={`${formId}-price`} optional>
          <MoneyInput
            id={`${formId}-price`}
            value={draft.price}
            placeholder="49,90"
            onChange={(price) => setDraft((current) => ({ ...current, price }))}
          />
        </Field>
        <Field label="Nº de páginas" htmlFor={`${formId}-pages`} optional>
          <input
            id={`${formId}-pages`}
            inputMode="numeric"
            value={draft.pages}
            maxLength={5}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                pages: event.target.value.replace(/\D/g, "").slice(0, 5),
              }))
            }
            className={inputClass}
            placeholder="320"
          />
        </Field>
        <Field label="ISBN" htmlFor={`${formId}-isbn`} optional>
          <input
            id={`${formId}-isbn`}
            value={draft.isbn}
            maxLength={17}
            onChange={(event) =>
              setDraft((current) => ({ ...current, isbn: event.target.value }))
            }
            className={inputClass}
            placeholder="978-65-00-00000-0"
          />
        </Field>
      </div>

      <section className="w-full min-w-0 rounded-[28px] border border-white/70 bg-white/55 p-4 sm:p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-medium text-ink">Central de links de venda</h2>
          <p className="text-sm leading-relaxed text-ink/60">
            Escolha a plataforma e cole o endereço. O exemplar autografado gera o
            link do WhatsApp sozinho.
          </p>
        </div>

        <div className="mt-4 flex w-full min-w-0 flex-col gap-3">
          {draft.channels.map((channel) => (
            <ChannelCard
              key={channel.kind}
              channel={channel}
              title={draft.title}
              onChange={(next) =>
                setDraft((current) => ({
                  ...current,
                  channels: current.channels.map((item) =>
                    item.kind === next.kind ? next : item,
                  ),
                }))
              }
              onRemove={() =>
                setDraft((current) => ({
                  ...current,
                  channels: current.channels.filter(
                    (item) => item.kind !== channel.kind,
                  ),
                }))
              }
            />
          ))}
        </div>

        <button
          type="button"
          disabled={remaining.length === 0}
          onClick={() => setPickerOpen((open) => !open)}
          className="mt-4 inline-flex h-11 items-center gap-2 rounded-2xl border border-dashed border-ink/25 px-4 text-sm font-medium text-ink transition hover:bg-white/70 disabled:opacity-40"
        >
          <Plus className="size-4" strokeWidth={1.7} />
          Adicionar Canal de Venda
        </button>

        {pickerOpen && remaining.length > 0 ? (
          <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-ink/10 bg-white/80 p-3">
            {SHOP_CHANNEL_GROUPS.map((group) => {
              const options = remaining.filter((option) => option.group === group.id);
              if (options.length === 0) return null;
              return (
                <div key={group.id}>
                  <p className="px-1 text-[11px] font-medium tracking-[0.18em] text-ink/40 uppercase">
                    {group.title}
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {options.map((option) => (
                      <button
                        key={option.kind}
                        type="button"
                        onClick={() => {
                          setDraft((current) => ({
                            ...current,
                            channels: [
                              ...current.channels,
                              emptyChannel(option.kind),
                            ],
                          }));
                          setPickerOpen(false);
                        }}
                        className="flex items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-ink/5"
                      >
                        <PlatformMark kind={option.kind} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-ink">
                            {option.label}
                          </span>
                          <span className="block truncate text-[11px] text-ink/50">
                            {option.hint}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </section>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {saved ? (
        <p className="inline-flex items-center gap-2 text-sm text-ink/70">
          <Check className="size-4" strokeWidth={1.8} />
          Livro salvo na loja.
        </p>
      ) : null}
    </form>
  );
}

function CoverField({
  inputId,
  src,
  compressing,
  onPick,
  onRemove,
}: {
  inputId: string;
  src: string | null;
  compressing: boolean;
  onPick: (file: File | undefined) => void;
  onRemove: () => void;
}) {
  return (
    <div>
      <label className="text-sm font-medium text-ink" htmlFor={inputId}>
        Capa do livro
      </label>
      <div className="relative mt-2 aspect-2/3 overflow-hidden rounded-2xl border border-ink/15 bg-white/70">
        {src ? (
          <img src={src} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 px-3 text-center text-ink/45">
            <ImagePlus className="size-5" strokeWidth={1.6} />
            <span className="text-xs leading-relaxed">
              {compressing ? "Otimizando…" : "Enviar capa"}
            </span>
          </div>
        )}
        {compressing ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="size-5 animate-spin text-ink" />
          </div>
        ) : null}
      </div>
      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          onPick(file);
        }}
      />
      <div className="mt-2 flex gap-2">
        <label
          htmlFor={inputId}
          className="inline-flex h-9 cursor-pointer items-center rounded-xl bg-white/80 px-3 text-xs font-medium text-ink ring-1 ring-ink/10"
        >
          {src ? "Trocar" : "Escolher"}
        </label>
        {src ? (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex h-9 items-center rounded-xl px-3 text-xs font-medium text-ink/55 hover:text-ink"
          >
            Remover
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ChannelCard({
  channel,
  title,
  onChange,
  onRemove,
}: {
  channel: DraftChannel;
  title: string;
  onChange: (channel: DraftChannel) => void;
  onRemove: () => void;
}) {
  const option = SHOP_CHANNEL_OPTIONS.find((item) => item.kind === channel.kind);
  return (
    <div className="w-full min-w-0 max-w-full rounded-2xl border border-ink/10 bg-white/80 p-3">
      <div className="flex items-center gap-3">
        <PlatformMark kind={channel.kind} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{option?.label}</p>
          <p className="truncate text-[11px] text-ink/50">{option?.hint}</p>
        </div>
        <button
          type="button"
          aria-label={`Remover ${option?.label ?? "canal"}`}
          onClick={onRemove}
          className="inline-flex size-8 items-center justify-center rounded-full text-ink/45 hover:bg-ink/5 hover:text-ink"
        >
          <X className="size-4" strokeWidth={1.7} />
        </button>
      </div>
      {channel.kind === "autografado" ? (
        <AutographFields channel={channel} title={title} onChange={onChange} />
      ) : (
        <input
          value={channel.url}
          onChange={(event) =>
            onChange({ ...channel, url: event.target.value })
          }
          placeholder="https://"
          inputMode="url"
          className={cn(inputClass, "mt-3 max-w-full")}
        />
      )}
    </div>
  );
}

function AutographFields({
  channel,
  title,
  onChange,
}: {
  channel: Extract<DraftChannel, { kind: "autografado" }>;
  title: string;
  onChange: (channel: DraftChannel) => void;
}) {
  const digits = normalizeWhatsapp(channel.whatsapp);
  const cents = parseBrlToCents(channel.price);
  const ready = Boolean(digits && cents != null && title.trim());
  const priceLabel = cents == null ? "" : formatBrl(cents);
  const href =
    digits && priceLabel && title.trim()
      ? autographCheckoutUrl(digits, title, priceLabel)
      : "";
  const [copied, setCopied] = useState(false);

  return (
    <div className="mt-3 flex w-full min-w-0 max-w-full flex-col gap-3">
      <label className="block w-full min-w-0 text-xs font-medium text-ink/70">
        WhatsApp com DDD
        <input
          value={channel.whatsapp}
          inputMode="tel"
          placeholder="(11) 99999-9999"
          onChange={(event) =>
            onChange({ ...channel, whatsapp: event.target.value })
          }
          className={cn(inputClass, "mt-1.5 max-w-full")}
        />
      </label>
      <label className="block w-full min-w-0 text-xs font-medium text-ink/70">
        Valor do livro autografado + frete
        <span className="mt-1.5 block w-full min-w-0">
          <MoneyInput
            value={channel.price}
            placeholder="49,90"
            onChange={(price) => onChange({ ...channel, price })}
          />
        </span>
      </label>
      <div className="w-full min-w-0 max-w-full rounded-2xl bg-ink/4 px-3 py-3">
        <p className="text-[11px] font-medium tracking-[0.16em] text-ink/40 uppercase">
          Mensagem no WhatsApp
        </p>
        <p className="mt-2 text-sm leading-relaxed wrap-break-word text-ink/75">
          {ready
            ? autographMessage(title, priceLabel)
            : "O link aparece quando o título, o WhatsApp e o valor estiverem preenchidos."}
        </p>
        {href ? (
          <div className="mt-3 flex w-full min-w-0 max-w-full items-center gap-2">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              title={href}
              className="flex h-12 min-w-0 flex-1 items-center overflow-hidden rounded-2xl border border-ink/15 bg-white/80 px-4 text-sm text-ink underline decoration-ink/20 underline-offset-2"
            >
              <span className="truncate">{href}</span>
            </a>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(href).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                });
              }}
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-ink/15 bg-white/80 text-ink/60 hover:text-ink"
              aria-label="Copiar link do WhatsApp"
            >
              {copied ? (
                <Check className="size-4" />
              ) : (
                <Copy className="size-4" />
              )}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function MoneyInput({
  id,
  value,
  placeholder,
  onChange,
}: {
  id?: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className="flex h-12 w-full min-w-0 max-w-full items-center rounded-2xl border border-ink/15 bg-white/80 px-4">
      <span className="shrink-0 text-sm text-ink/45">R$</span>
      <input
        id={id}
        value={value}
        inputMode="decimal"
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="ml-2 h-full min-w-0 w-full flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink/35"
      />
    </span>
  );
}

function Field({
  label,
  htmlFor,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label className="text-sm font-medium text-ink" htmlFor={htmlFor}>
          {label}
        </label>
        {optional ? (
          <span className="text-[11px] text-ink/40">Opcional</span>
        ) : null}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}

const inputClass =
  "h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-sm text-ink outline-none placeholder:text-ink/35";

function emptyChannel(kind: ShopChannelKind): DraftChannel {
  if (kind === "autografado") {
    return { kind, whatsapp: "", price: "" };
  }
  return { kind, url: "" };
}

function toDraft(book: ShopBook | null): Draft {
  if (!book) {
    return {
      id: null,
      title: "",
      subtitle: "",
      synopsis: "",
      pages: "",
      isbn: "",
      price: "",
      hasCover: false,
      updatedAt: null,
      coverDataUrl: null,
      coverRemoved: false,
      channels: [],
    };
  }

  return {
    id: book.id,
    title: book.title,
    subtitle: book.subtitle,
    synopsis: book.synopsis,
    pages: book.pageCount ? String(book.pageCount) : "",
    isbn: book.isbn,
    price: book.priceCents == null ? "" : formatBrl(book.priceCents),
    hasCover: book.hasCover,
    updatedAt: book.updatedAt,
    coverDataUrl: null,
    coverRemoved: false,
    channels: book.channels.map((channel) =>
      channel.kind === "autografado"
        ? {
            kind: "autografado" as const,
            whatsapp: formatWhatsapp(channel.whatsapp),
            price: formatBrl(channel.priceCents),
          }
        : { kind: channel.kind, url: channel.url },
    ),
  };
}

function toInput(draft: Draft): ShopBookInput {
  const channels: ShopChannelInput[] = draft.channels.map((channel) =>
    channel.kind === "autografado"
      ? { kind: "autografado", whatsapp: channel.whatsapp, price: channel.price }
      : { kind: channel.kind, url: channel.url },
  );

  return {
    id: draft.id ?? undefined,
    title: draft.title,
    subtitle: draft.subtitle,
    synopsis: draft.synopsis,
    pages: draft.pages,
    isbn: draft.isbn,
    price: draft.price,
    cover: draft.coverDataUrl
      ? { type: "replace", dataUrl: draft.coverDataUrl }
      : draft.coverRemoved
        ? { type: "remove" }
        : { type: "keep" },
    channels,
  };
}

"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { ContactMark } from "@/components/author-site/contact-mark";
import type { AuthorPageData } from "@/lib/author-site/page-data";
import {
  AUTHOR_SITE_LINK_KINDS,
  AUTHOR_SITE_LINK_META,
  authorSitePublicLinks,
  emptyAuthorSiteLink,
  type AuthorSiteLink,
  type AuthorSiteLinkKind,
  type AuthorSiteLinks,
} from "@/lib/author-site/site-links";
import { cn } from "@/lib/utils";

const MAX_LINKS = 16;

export function AuthorLinks({
  data,
  isEditing,
  onChange,
}: {
  data: AuthorPageData;
  isEditing: boolean;
  onChange: (patch: (current: AuthorPageData) => AuthorPageData) => void;
}) {
  const links = data.links;
  const publicLinks = authorSitePublicLinks(links.items);
  const showIcons = links.showIcons && publicLinks.length > 0;
  const title = links.treeTitle.trim() || "Onde me encontrar";

  if (!isEditing && !showIcons) return null;

  function patchLinks(patch: (current: AuthorSiteLinks) => AuthorSiteLinks) {
    onChange((current) => ({ ...current, links: patch(current.links) }));
  }

  return (
    <section id="links" className="scroll-mt-24 px-4 py-10 sm:py-14">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center">
        <h2 className="text-center font-serif text-3xl tracking-tight sm:text-4xl">
          {title}
        </h2>
        {showIcons ? <IconRow items={publicLinks} className="mt-6" /> : null}
        {isEditing ? <LinksEditor links={links} onPatch={patchLinks} /> : null}
      </div>
    </section>
  );
}

function IconRow({
  items,
  className,
}: {
  items: { item: AuthorSiteLink; href: string }[];
  className?: string;
}) {
  const size =
    items.length <= 3 ? "size-12" : items.length <= 8 ? "size-11" : "size-10";

  return (
    <ul
      className={cn(
        "flex max-w-3xl flex-wrap items-center justify-center gap-2 sm:gap-3",
        className,
      )}
    >
      {items.map(({ item, href }) => {
        const label = item.label.trim() || AUTHOR_SITE_LINK_META[item.kind].label;
        return (
          <li key={item.id}>
            <a
              href={href}
              aria-label={label}
              title={label}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel={href.startsWith("http") ? "noreferrer" : undefined}
              className={cn(
                "inline-flex items-center justify-center rounded-full border border-current/20 bg-current/5 transition hover:bg-current/10",
                size,
              )}
            >
              <ContactMark kind={item.kind} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function LinksEditor({
  links,
  onPatch,
}: {
  links: AuthorSiteLinks;
  onPatch: (patch: (current: AuthorSiteLinks) => AuthorSiteLinks) => void;
}) {
  const [kind, setKind] = useState<AuthorSiteLinkKind>("instagram");
  const atLimit = links.items.length >= MAX_LINKS;

  function updateItem(id: string, patch: Partial<AuthorSiteLink>) {
    onPatch((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  return (
    <div
      className="mt-8 w-full max-w-3xl rounded-3xl border border-neutral-200 bg-white p-4 text-neutral-800 shadow-sm sm:p-5"
      style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif", color: "#1c1917" }}
    >
      <p className="text-[10px] font-medium tracking-[0.18em] text-neutral-500 uppercase">
        Links do autor
      </p>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        Cada rede e cada contato entra separado. No site publicado aparecem o
        título e os ícones dos links visíveis. Estes controles ficam fora do
        site publicado.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <TogglePill
          pressed={links.showIcons}
          onClick={() =>
            onPatch((current) => ({ ...current, showIcons: !current.showIcons }))
          }
        >
          Mostrar ícones
        </TogglePill>
      </div>
      <div className="mt-4">
        <Field label="Título da seção">
          <input
            value={links.treeTitle}
            onChange={(event) =>
              onPatch((current) => ({ ...current, treeTitle: event.target.value }))
            }
            className={fieldClass}
          />
        </Field>
      </div>
      <ul className="mt-4 space-y-3">
        {links.items.map((item) => (
          <li
            key={item.id}
            className="grid gap-2 rounded-2xl border border-neutral-200 p-3 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto]"
          >
            <label className="sr-only" htmlFor={`${item.id}-kind`}>
              Tipo de {item.label}
            </label>
            <select
              id={`${item.id}-kind`}
              value={item.kind}
              onChange={(event) => {
                const nextKind = event.target.value as AuthorSiteLinkKind;
                const previous = AUTHOR_SITE_LINK_META[item.kind].label;
                updateItem(item.id, {
                  kind: nextKind,
                  label:
                    item.label.trim() === previous
                      ? AUTHOR_SITE_LINK_META[nextKind].label
                      : item.label,
                });
              }}
              className={fieldClass}
            >
              {AUTHOR_SITE_LINK_KINDS.map((option) => (
                <option key={option} value={option}>
                  {AUTHOR_SITE_LINK_META[option].label}
                </option>
              ))}
            </select>
            <div className="grid gap-2 sm:col-span-1">
              <input
                aria-label={`Nome de ${item.label}`}
                value={item.label}
                onChange={(event) => updateItem(item.id, { label: event.target.value })}
                placeholder="Nome do link"
                className={fieldClass}
              />
              <input
                aria-label={`Endereço de ${item.label}`}
                value={item.href}
                onChange={(event) => updateItem(item.id, { href: event.target.value })}
                placeholder={AUTHOR_SITE_LINK_META[item.kind].placeholder}
                className={fieldClass}
              />
            </div>
            <div className="flex gap-1 sm:flex-col">
              <button
                type="button"
                aria-pressed={item.enabled}
                aria-label={item.enabled ? `Omitir ${item.label}` : `Exibir ${item.label}`}
                onClick={() => updateItem(item.id, { enabled: !item.enabled })}
                className="inline-flex size-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
              >
                {item.enabled ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
              <button
                type="button"
                aria-label={`Remover ${item.label}`}
                onClick={() =>
                  onPatch((current) => ({
                    ...current,
                    items: current.items.filter((entry) => entry.id !== item.id),
                  }))
                }
                className="inline-flex size-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <select
          aria-label="Tipo do novo link"
          value={kind}
          onChange={(event) => setKind(event.target.value as AuthorSiteLinkKind)}
          className={cn(fieldClass, "sm:max-w-48")}
        >
          {AUTHOR_SITE_LINK_KINDS.map((option) => (
            <option key={option} value={option}>
              {AUTHOR_SITE_LINK_META[option].label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={atLimit}
          onClick={() =>
            onPatch((current) =>
              current.items.length >= MAX_LINKS
                ? current
                : { ...current, items: [...current.items, emptyAuthorSiteLink(kind)] },
            )
          }
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-sm font-medium text-white disabled:opacity-50"
        >
          <Plus className="size-4" />
          Adicionar link
        </button>
      </div>
      {atLimit ? (
        <p className="mt-2 text-xs text-neutral-500">
          O site aceita até {MAX_LINKS} links.
        </p>
      ) : null}
    </div>
  );
}

function TogglePill({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-medium tracking-wide",
        pressed
          ? "border-neutral-900 bg-neutral-900 text-white"
          : "border-neutral-300 bg-white text-neutral-600",
      )}
    >
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-medium text-neutral-500">
      {label}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

const fieldClass =
  "h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-900 outline-none focus:border-neutral-400";

"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { bookShelfClassName, bookShelfItemClassName } from "@/components/author-site/book-shelf";
import { ImageSlot, InlineText } from "@/components/author-site/inline-edit";
import type { AuthorPageData } from "@/lib/author-site/page-data";
import {
  AUTHOR_SITE_PRESS_KINDS,
  AUTHOR_SITE_PRESS_META,
  authorPressHref,
  authorPressItemLimit,
  canAddAuthorPressItem,
  emptyAuthorSitePressItem,
  type AuthorSitePressItem,
  type AuthorSitePressKind,
} from "@/lib/author-site/press";
export function PressClippings({
  data,
  isEditing,
  onChange,
}: {
  data: AuthorPageData;
  isEditing: boolean;
  onChange: (patch: (current: AuthorPageData) => AuthorPageData) => void;
}) {
  const items = data.press.items.filter(
    (item) => isEditing || pressItemVisible(item),
  );
  if (!isEditing && items.length === 0) return null;

  function patchItems(next: AuthorSitePressItem[]) {
    onChange((current) => ({
      ...current,
      press: { ...current.press, items: next },
    }));
  }

  return (
    <div className="relative mx-auto mt-14 w-full max-w-5xl">
      <div className={bookShelfClassName()}>
        {items.map((item) => (
          <PressCard
            key={item.id}
            item={item}
            count={Math.max(items.length, 1)}
            isEditing={isEditing}
            onChange={(next) =>
              patchItems(
                data.press.items.map((entry) => (entry.id === item.id ? next : entry)),
              )
            }
            onRemove={() =>
              patchItems(data.press.items.filter((entry) => entry.id !== item.id))
            }
          />
        ))}
      </div>
      {isEditing ? (
        <PressAdder
          count={data.press.items.length}
          onAdd={(kind) => patchItems([...data.press.items, emptyAuthorSitePressItem(kind)])}
        />
      ) : null}
    </div>
  );
}

function PressCard({
  item,
  count,
  isEditing,
  onChange,
  onRemove,
}: {
  item: AuthorSitePressItem;
  count: number;
  isEditing: boolean;
  onChange: (item: AuthorSitePressItem) => void;
  onRemove: () => void;
}) {
  const href = authorPressHref(item.href);
  const hover = "hover:bg-white/10";

  return (
    <article className={bookShelfItemClassName(count)}>
      {isEditing ? (
        <button
          type="button"
          aria-label={`Remover ${item.title}`}
          onClick={onRemove}
          className="absolute -top-3 -right-3 z-10 inline-flex size-8 items-center justify-center rounded-full border border-white/20 bg-white text-neutral-800 shadow-sm"
        >
          <Trash2 className="size-3.5" />
        </button>
      ) : null}
      {item.kind === "imagem" ? (
        <ImageSlot
          src={item.image}
          alt={item.title || "Imagem da imprensa"}
          isEditing={isEditing}
          preset="cover"
          fallback="I"
          className="mb-4 aspect-4/3 w-full"
          onChange={(image) => onChange({ ...item, image })}
        />
      ) : null}
      {isEditing ? (
        <select
          aria-label="Tipo do registro"
          value={item.kind}
          onChange={(event) =>
            onChange({ ...item, kind: event.target.value as AuthorSitePressKind })
          }
          className="mb-3 h-8 w-full rounded-full border border-white/30 bg-transparent px-3 text-center text-[11px] tracking-widest uppercase"
        >
          {AUTHOR_SITE_PRESS_KINDS.map((kind) => (
            <option key={kind} value={kind} className="text-neutral-900">
              {AUTHOR_SITE_PRESS_META[kind].label}
            </option>
          ))}
        </select>
      ) : (
        <p className="mb-2 text-[10px] tracking-[0.22em] uppercase opacity-70">
          {AUTHOR_SITE_PRESS_META[item.kind].label}
        </p>
      )}
      <InlineText
        as="h4"
        value={item.title}
        isEditing={isEditing}
        singleLine
        hoverClass={hover}
        className="text-base font-bold"
        onChange={(title) => onChange({ ...item, title })}
      />
      {item.kind !== "imagem" && (isEditing || item.source.trim()) ? (
        <InlineText
          as="p"
          value={item.source}
          isEditing={isEditing}
          singleLine
          hoverClass={hover}
          className="mt-1 text-xs tracking-widest uppercase opacity-70"
          onChange={(source) => onChange({ ...item, source })}
        />
      ) : null}
      {item.kind === "texto" ? (
        <InlineText
          as="p"
          value={item.text}
          isEditing={isEditing}
          hoverClass={hover}
          className="mt-3 text-sm leading-relaxed opacity-90"
          onChange={(text) => onChange({ ...item, text })}
        />
      ) : null}
      {isEditing ? (
        <input
          type="url"
          value={item.href}
          placeholder="https://..."
          aria-label={`Link de ${item.title}`}
          onChange={(event) => onChange({ ...item, href: event.target.value })}
          className="mt-3 w-full border-b border-white/40 bg-transparent px-1 py-1 text-center text-[11px] outline-none placeholder:text-white/50"
        />
      ) : href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="mt-4 border border-white/70 px-4 py-1 text-xs tracking-widest uppercase transition hover:bg-white hover:text-black"
        >
          Abrir
        </a>
      ) : null}
    </article>
  );
}

function PressAdder({
  count,
  onAdd,
}: {
  count: number;
  onAdd: (kind: AuthorSitePressKind) => void;
}) {
  const [kind, setKind] = useState<AuthorSitePressKind>("materia");
  const atLimit = !canAddAuthorPressItem(count);

  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <select
          aria-label="Tipo do novo registro"
          value={kind}
          onChange={(event) => setKind(event.target.value as AuthorSitePressKind)}
          className="h-10 rounded-full border border-white/40 bg-transparent px-3 text-xs tracking-widest uppercase"
        >
          {AUTHOR_SITE_PRESS_KINDS.map((option) => (
            <option key={option} value={option} className="text-neutral-900">
              {AUTHOR_SITE_PRESS_META[option].addLabel}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={atLimit}
          onClick={() => onAdd(kind)}
          className="inline-flex h-10 items-center gap-2 border border-dashed border-white/50 px-4 text-xs tracking-widest uppercase disabled:opacity-50"
        >
          <Plus className="size-3.5" />
          Acrescentar
        </button>
      </div>
      {atLimit ? (
        <p className="text-xs opacity-70">
          A imprensa aceita até {authorPressItemLimit()} registros.
        </p>
      ) : null}
    </div>
  );
}

function pressItemVisible(item: AuthorSitePressItem) {
  if (item.kind === "imagem") return Boolean(item.image || item.title.trim());
  if (item.kind === "texto") return Boolean(item.title.trim() || item.text.trim());
  return Boolean(item.title.trim() || item.source.trim() || authorPressHref(item.href));
}

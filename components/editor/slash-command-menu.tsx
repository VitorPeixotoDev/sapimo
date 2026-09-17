"use client";

import { useEffect, useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import { posToDOMRect } from "@tiptap/core";
import { FileOutput, Heading1, Minus, Quote, Sparkles } from "lucide-react";
import {
  getSlashQuery,
  normalizeSlashText,
  type SlashQuery,
} from "@/lib/editor/literary";
import { cn } from "@/lib/utils";

type SlashItem = {
  id: "capitulo" | "cena" | "fala" | "citacao" | "quebra";
  label: string;
  hint: string;
  keywords: string[];
  icon: typeof Heading1;
  run: (editor: Editor, range: SlashQuery) => void;
};

const ITEMS: SlashItem[] = [
  {
    id: "capitulo",
    label: "Capítulo",
    hint: "/capítulo",
    keywords: ["capitulo", "capítulo", "h1", "titulo", "título"],
    icon: Heading1,
    run: (editor, range) => {
      editor.chain().focus().deleteRange(range).toggleChapterTitle().run();
    },
  },
  {
    id: "cena",
    label: "Cena",
    hint: "/cena",
    keywords: ["cena", "quebra", "asterisco"],
    icon: Sparkles,
    run: (editor, range) => {
      editor.chain().focus().deleteRange(range).insertSceneBreak().run();
    },
  },
  {
    id: "fala",
    label: "Fala",
    hint: "/fala",
    keywords: ["fala", "dialogo", "diálogo", "travessao", "travessão"],
    icon: Minus,
    run: (editor, range) => {
      editor.chain().focus().deleteRange(range).insertDialogueLine().run();
    },
  },
  {
    id: "citacao",
    label: "Citação / Bilhete",
    hint: "/citação",
    keywords: ["citacao", "citação", "bilhete", "quote"],
    icon: Quote,
    run: (editor, range) => {
      editor.chain().focus().deleteRange(range).toggleLiteraryQuote().run();
    },
  },
  {
    id: "quebra",
    label: "Quebra de página",
    hint: "/página",
    keywords: ["pagina", "página", "quebra", "page"],
    icon: FileOutput,
    run: (editor, range) => {
      editor.chain().focus().deleteRange(range).insertPageBreak().run();
    },
  },
];

function matchingItems(query: string) {
  const needle = normalizeSlashText(query.trim());
  if (!needle) return ITEMS;
  return ITEMS.filter((item) =>
    item.keywords.some((keyword) => normalizeSlashText(keyword).startsWith(needle)),
  );
}

type SlashCommandMenuProps = {
  editor: Editor;
};

export function SlashCommandMenu({ editor }: SlashCommandMenuProps) {
  const slash = useEditorState({
    editor,
    selector: ({ editor: instance }) => getSlashQuery(instance),
  });
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const slashKey = slash ? `${slash.from}:${slash.query}` : null;
  const visibleSlash = slash && slashKey !== dismissedKey ? slash : null;
  const items = visibleSlash ? matchingItems(visibleSlash.query) : [];

  useEffect(() => {
    setIndex(0);
    setDismissedKey(null);
  }, [slash?.query, slash?.from]);

  useEffect(() => {
    if (!visibleSlash) {
      setRect(null);
      return;
    }

    setRect(posToDOMRect(editor.view, visibleSlash.from, visibleSlash.to));
  }, [editor, visibleSlash]);

  useEffect(() => {
    if (!visibleSlash || items.length === 0) return;
    const range = visibleSlash;
    const options = items;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        event.stopPropagation();
        setIndex((current) => (current + 1) % options.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        setIndex((current) => (current - 1 + options.length) % options.length);
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        const item = options[index] ?? options[0];
        if (item) item.run(editor, range);
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setDismissedKey(`${range.from}:${range.query}`);
      }
    }

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [editor, index, items, visibleSlash]);

  if (!visibleSlash || items.length === 0 || !rect) return null;

  const openUpward = rect.bottom + 220 > window.innerHeight;

  return (
    <div
      role="listbox"
      aria-label="Comandos de barra"
      className="fixed z-50 w-64 overflow-hidden rounded-2xl border border-gray-100 bg-white/95 p-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-md"
      style={{
        left: Math.min(rect.left, window.innerWidth - 272),
        top: openUpward ? undefined : rect.bottom + 8,
        bottom: openUpward ? window.innerHeight - rect.top + 8 : undefined,
      }}
    >
      <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-medium tracking-wide text-gray-400 uppercase">
        Comandos
      </p>
      {items.map((item, itemIndex) => {
        const Icon = item.icon;
        const active = itemIndex === index;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={active}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setIndex(itemIndex)}
            onClick={() => item.run(editor, visibleSlash)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
              active ? "bg-gray-100" : "hover:bg-gray-50",
            )}
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-gray-100 text-gray-600">
              <Icon className="size-4" />
            </span>
            <span>
              <span className="block text-sm font-medium text-gray-800">{item.label}</span>
              <span className="block text-xs text-gray-400">{item.hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

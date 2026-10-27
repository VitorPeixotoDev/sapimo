"use client";

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { suggestWord } from "@/lib/spellcheck/spellcheck-client";
import {
  addSessionVocabularyWord,
  hasSessionVocabularyWord,
  ignoreMisspelledWord,
  replaceWordRange,
  type SpellcheckStorage,
} from "@/lib/spellcheck/spellcheck-extension";
import { vocabularyToken } from "@/lib/spellcheck/session-vocabulary";
import { wordAtPos } from "@/lib/spellcheck/words";
import { withShortcut } from "@/lib/editor/mod-key";
import { cn } from "@/lib/utils";

type MenuState = {
  x: number;
  y: number;
  from: number;
  to: number;
  text: string;
  misspelled: boolean;
};

type EditorContextMenuProps = {
  editor: Editor;
  enabled: boolean;
  onConsult: (word: string, from: number, to: number) => void;
  onAnnotate: () => void;
  onPublishTasting?: () => void;
};

export function EditorContextMenu({
  editor,
  enabled,
  onConsult,
  onAnnotate,
  onPublishTasting,
}: EditorContextMenuProps) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    if (!enabled || !editor) return;

    function onContextMenu(event: MouseEvent) {
      if (!enabled) return;
      const target = event.target;
      if (!(target instanceof Element) || !target.closest(".tiptap")) return;

      event.preventDefault();
      const coords = editor.view.posAtCoords({
        left: event.clientX,
        top: event.clientY,
      });
      if (!coords) return;

      const range = wordAtPos(editor.state, coords.pos);
      const { from, to } = editor.state.selection;
      const selected = from !== to;
      const span = selected
        ? { from, to, text: editor.state.doc.textBetween(from, to, " ").trim() }
        : range
          ? { from: range.from, to: range.to, text: range.word }
          : { from: coords.pos, to: coords.pos, text: "" };

      if (span.from !== span.to) {
        editor.chain().setTextSelection({ from: span.from, to: span.to }).run();
      }

      const storage = editor.storage.spellcheck as SpellcheckStorage | undefined;
      const misspelled = Boolean(
        span.text && storage?.misspelled.has(span.text.toLocaleLowerCase("pt-BR")),
      );

      setMenu({
        x: event.clientX,
        y: event.clientY,
        from: span.from,
        to: span.to,
        text: span.text,
        misspelled,
      });
    }

    function onClose() {
      setMenu(null);
    }

    const dom = editor.view.dom;
    dom.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onClose);
    window.addEventListener("pointerdown", onClose);
    return () => {
      dom.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onClose);
      window.removeEventListener("pointerdown", onClose);
    };
  }, [editor, enabled]);

  useEffect(() => {
    if (!menu?.misspelled || !menu.text) return;
    let cancelled = false;
    void suggestWord(menu.text, 5).then((next) => {
      if (!cancelled) setSuggestions(next);
    });
    return () => {
      cancelled = true;
    };
  }, [menu?.misspelled, menu?.text]);

  if (!menu) return null;

  const empty = menu.from === menu.to;
  const vocabularyWord = vocabularyToken(menu.text);
  const inVocabulary = vocabularyWord
    ? hasSessionVocabularyWord(editor, vocabularyWord)
    : false;

  return (
    <div
      data-preserve-editor-focus
      role="menu"
      className="fixed z-50 min-w-52 rounded-2xl border border-gray-100 bg-white/95 p-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-md"
      style={{
        left: Math.min(menu.x, window.innerWidth - 240),
        top: Math.min(menu.y, window.innerHeight - 320),
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <MenuItem
        tone="accent"
        disabled={!menu.text}
        onClick={() => {
          onConsult(menu.text, menu.from, menu.to);
          setMenu(null);
        }}
      >
        Ideias afins
      </MenuItem>
      {vocabularyWord ? (
        <MenuItem
          disabled={inVocabulary}
          onClick={() => {
            addSessionVocabularyWord(editor, vocabularyWord);
            setMenu(null);
          }}
        >
          {inVocabulary ? "No vocabulário" : "Acrescentar ao vocabulário"}
        </MenuItem>
      ) : null}
      <MenuDivider />
      {menu.misspelled && suggestions.length > 0 ? (
        <>
          {suggestions.map((suggestion) => (
            <MenuItem
              key={suggestion}
              onClick={() => {
                replaceWordRange(editor, menu.from, menu.to, suggestion);
                setMenu(null);
              }}
            >
              {suggestion}
            </MenuItem>
          ))}
          <MenuItem
            onClick={() => {
              ignoreMisspelledWord(editor, menu.text);
              setMenu(null);
            }}
          >
            Ignorar palavra
          </MenuItem>
          <MenuDivider />
        </>
      ) : null}

      <MenuItem
        disabled={empty}
        onClick={() => {
          void navigator.clipboard.writeText(menu.text).then(() => {
            editor.chain().focus().deleteSelection().run();
          });
          setMenu(null);
        }}
      >
        {withShortcut("Recortar", "Mod-x")}
      </MenuItem>
      <MenuItem
        disabled={empty}
        onClick={() => {
          void navigator.clipboard.writeText(menu.text);
          setMenu(null);
        }}
      >
        {withShortcut("Copiar", "Mod-c")}
      </MenuItem>
      <MenuItem
        onClick={() => {
          void navigator.clipboard.readText().then((text) => {
            editor.commands.pastePlainText(text);
          });
          setMenu(null);
        }}
      >
        {withShortcut("Colar sem formatação", "Mod-Shift-v")}
      </MenuItem>
      <MenuDivider />
      <MenuItem
        disabled={empty}
        onClick={() => {
          editor.chain().toggleBold().run();
          setMenu(null);
        }}
      >
        {withShortcut("Negrito", "Mod-b")}
      </MenuItem>
      <MenuItem
        disabled={empty}
        onClick={() => {
          editor.chain().toggleItalic().run();
          setMenu(null);
        }}
      >
        {withShortcut("Itálico", "Mod-i")}
      </MenuItem>
      <MenuItem
        disabled={empty}
        onClick={() => {
          editor.chain().clearSelectionFormatting().run();
          setMenu(null);
        }}
      >
        {withShortcut("Limpar formatação", "Mod-m")}
      </MenuItem>
      <MenuDivider />
      <MenuItem
        disabled={empty}
        onClick={() => {
          onAnnotate();
          setMenu(null);
        }}
      >
        Criar anotação
      </MenuItem>
      {onPublishTasting ? (
        <MenuItem
          disabled={empty}
          onClick={() => {
            onPublishTasting();
            setMenu(null);
          }}
        >
          Disponibilizar para degustação
        </MenuItem>
      ) : null}
      <MenuItem
        disabled={!menu.text}
        onClick={() => {
          onConsult(menu.text, menu.from, menu.to);
          setMenu(null);
        }}
      >
        Consultar dicionário
      </MenuItem>
    </div>
  );
}

function MenuDivider() {
  return <div className="my-1 h-px bg-gray-100" />;
}

function MenuItem({
  children,
  onClick,
  disabled,
  tone = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "default" | "accent";
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "block w-full rounded-xl px-3 py-1.5 text-left text-sm transition-colors",
        tone === "accent"
          ? "bg-gray-950 font-medium text-white hover:bg-gray-800"
          : "text-gray-700 hover:bg-gray-50",
        disabled && "cursor-not-allowed opacity-40 hover:bg-transparent",
      )}
    >
      {children}
    </button>
  );
}

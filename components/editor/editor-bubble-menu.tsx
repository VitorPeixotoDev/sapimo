"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  ALargeSmall,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignVerticalSpaceAround,
  Bold,
  BookOpenText,
  FileOutput,
  Heading1,
  Heading2,
  Highlighter,
  IndentIncrease,
  Italic,
  ListIndentDecrease,
  ListIndentIncrease,
  Minus,
  Paintbrush,
  Plus,
  RemoveFormatting,
  Rows3,
  Settings2,
  Sparkles,
  StickyNote,
  Strikethrough,
  Type,
  Underline,
  UnfoldHorizontal,
  X,
} from "lucide-react";
import { AnnotationColorPills } from "@/components/editor/annotation-color-pills";
import {
  ANNOTATION_NOTE_MAX_LENGTH,
  applyAnnotationColor,
  ensureSelectionAnnotation,
  getSelectionAnnotation,
  saveSelectionAnnotationNote,
} from "@/lib/editor/annotation";
import { getSlashQuery, isDialogueText } from "@/lib/editor/literary";
import {
  LINE_HEIGHT_RANGE,
  SELECTION_FONT_SIZES,
  SELECTION_HIGHLIGHTS,
  SELECTION_LETTER_SPACINGS,
  SELECTION_LINE_HEIGHTS,
  SELECTION_PARAGRAPH_SPACINGS,
  SELECTION_TEXT_COLORS,
  fontIdFromFamily,
  formatLineHeight,
  parseLineHeight,
  sameStyleValue,
} from "@/lib/editor/selection-formatting";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { WRITING_FONTS, writingFontFamilyValue } from "@/lib/editor-preferences";
import { withShortcut } from "@/lib/editor/mod-key";
import { suggestWord } from "@/lib/spellcheck/spellcheck-client";
import type { SpellcheckStorage } from "@/lib/spellcheck/spellcheck-extension";
import { addSessionVocabularyWord, replaceWordRange } from "@/lib/spellcheck/spellcheck-extension";
import { vocabularyToken } from "@/lib/spellcheck/session-vocabulary";
import { cn } from "@/lib/utils";

type EditorBubbleMenuProps = {
  editor: Editor;
  enabled?: boolean;
  forceShow?: boolean;
  dockInset?: number;
  onForceHide?: () => void;
  onVisibleChange?: (visible: boolean) => void;
  onOpenStyle: () => void;
  onConsult: (word: string, from: number, to: number) => void;
  onPublishTasting?: () => void;
};

type PanelId =
  | "font"
  | "size"
  | "color"
  | "lineHeight"
  | "letterSpacing"
  | "paragraphSpacing"
  | "note";

const iconButtonClass =
  "flex size-9 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200";

const bubbleTooltipClass =
  "z-400 rounded-full border border-gray-100 bg-white px-3 py-1 text-xs font-medium text-gray-600 shadow-md [&>*:last-child]:hidden";

const bubbleTooltipCollision = {
  side: "none",
  align: "shift",
  fallbackAxisSide: "none",
} as const;

const BUBBLE_VIEWPORT_PADDING = 12;
const BUBBLE_TOP_INSET = 88;

function getRightDockVirtualElement(rightInset = 0) {
  return {
    getBoundingClientRect: () =>
      new DOMRect(
        window.innerWidth - BUBBLE_VIEWPORT_PADDING - rightInset,
        BUBBLE_TOP_INSET,
        0,
        Math.max(0, window.innerHeight - BUBBLE_TOP_INSET - BUBBLE_VIEWPORT_PADDING),
      ),
  };
}

function formatLineHeightLabel(value: number) {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function currentBlockAttr(editor: Editor, key: string) {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth);
    if (node.type.name === "paragraph" || node.type.name === "heading") {
      const value = node.attrs[key];
      return typeof value === "string" && value.length > 0 ? value : null;
    }
  }
  return null;
}

function keepBubblePointer(event: { target: EventTarget | null; preventDefault: () => void }) {
  if (
    event.target instanceof Element &&
    event.target.closest("input, textarea, select, [data-allow-editor-blur]")
  ) {
    return;
  }
  event.preventDefault();
}

export function EditorBubbleMenu({
  editor,
  enabled = true,
  forceShow = false,
  dockInset = 0,
  onForceHide,
  onVisibleChange,
  onOpenStyle,
  onConsult,
  onPublishTasting,
}: EditorBubbleMenuProps) {
  const selection = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const { from, to } = instance.state.selection;
      const text = instance.state.doc.textBetween(from, to, " ").trim();
      const storage = instance.storage.spellcheck as SpellcheckStorage | undefined;
      const token = vocabularyToken(text);
      const tokenKey = token?.toLocaleLowerCase("pt-BR") ?? "";
      const inVocabulary = Boolean(tokenKey && storage?.vocabulary?.has(tokenKey));
      const isMisspelled = Boolean(
        tokenKey
          ? storage?.misspelled.has(tokenKey) && !inVocabulary
          : storage?.misspelled.has(text.toLocaleLowerCase("pt-BR")),
      );
      const textStyle = instance.getAttributes("textStyle") as {
        fontFamily?: string | null;
        fontSize?: string | null;
        color?: string | null;
        backgroundColor?: string | null;
        letterSpacing?: string | null;
      };

      return {
        bold: instance.isActive("bold"),
        italic: instance.isActive("italic"),
        underline: instance.isActive("underline"),
        strike: instance.isActive("strike"),
        heading1: instance.isActive("heading", { level: 1 }),
        heading2: instance.isActive("heading", { level: 2 }),
        blockquote: instance.isActive("blockquote"),
        dialogue:
          instance.isActive("paragraph") &&
          isDialogueText(instance.state.selection.$from.parent.textContent),
        textAlign: currentBlockAttr(instance, "textAlign"),
        lineHeight: currentBlockAttr(instance, "lineHeight"),
        paragraphSpacing: currentBlockAttr(instance, "paragraphSpacing"),
        firstLineIndent: currentBlockAttr(instance, "firstLineIndent"),
        painterArmed: Boolean(instance.storage.formatPainter?.armed),
        fontFamily: textStyle.fontFamily ?? null,
        fontSize: textStyle.fontSize ?? null,
        color: textStyle.color ?? null,
        backgroundColor: textStyle.backgroundColor ?? null,
        letterSpacing: textStyle.letterSpacing ?? null,
        text,
        from,
        to,
        isMisspelled,
        vocabularyToken: token,
        inVocabulary,
        annotation: getSelectionAnnotation(instance),
      };
    },
  });

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [lineHeightDraft, setLineHeightDraft] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteDraftKey, setNoteDraftKey] = useState("");
  const dismissedKeyRef = useRef<string | null>(null);
  const suggestionKey = selection?.isMisspelled ? selection.text : "";
  const selectionKey = `${selection?.from ?? 0}:${selection?.to ?? 0}`;
  const visibleSuggestions = suggestionKey ? suggestions : [];
  const currentFontId = fontIdFromFamily(selection?.fontFamily);
  const currentFont = WRITING_FONTS.find((font) => font.id === currentFontId);
  const currentSize =
    SELECTION_FONT_SIZES.find((size) => sameStyleValue(selection?.fontSize, size.value)) ??
    SELECTION_FONT_SIZES[0];
  const parsedLineHeight = parseLineHeight(selection?.lineHeight);
  const sliderValue = lineHeightDraft ?? parsedLineHeight ?? LINE_HEIGHT_RANGE.fallback;
  const getDockVirtualElement = useCallback(
    () => getRightDockVirtualElement(dockInset),
    [dockInset],
  );

  const shouldShowMenu = useCallback(
    ({
      editor: instance,
      from,
      to,
    }: {
      editor: Editor;
      from: number;
      to: number;
    }) => {
      if (!enabled || !instance.isEditable || instance.isActive("codeBlock")) {
        return false;
      }
      if (getSlashQuery(instance)) return false;
      if (instance.isActive("sceneBreak") || instance.isActive("pageBreak")) return false;
      if (dismissedKey === `${from}:${to}` || dismissedKeyRef.current === `${from}:${to}`) {
        return false;
      }
      if (forceShow) return true;
      return from !== to;
    },
    [dismissedKey, enabled, forceShow],
  );

  const bubbleOptions = useMemo(
    () => ({
      strategy: "fixed" as const,
      placement: "left" as const,
      offset: 0,
      flip: false,
      shift: false,
      size: false,
      inline: false,
      hide: false,
      autoPlacement: false,
      onShow: () => {
        onVisibleChange?.(true);
      },
      onHide: () => {
        const { from, to } = editor.state.selection;
        const key = `${from}:${to}`;
        if (dismissedKeyRef.current === key) {
          setOpenPanel(null);
          onForceHide?.();
          onVisibleChange?.(false);
          return;
        }
        if (!enabled || from === to) {
          setOpenPanel(null);
          onForceHide?.();
          onVisibleChange?.(false);
          return;
        }

        queueMicrotask(() => {
          if (editor.isDestroyed) return;
          const { from: nextFrom, to: nextTo } = editor.state.selection;
          if (nextFrom === nextTo) {
            setOpenPanel(null);
            onForceHide?.();
            onVisibleChange?.(false);
            return;
          }
          editor.view.dispatch(editor.state.tr.setMeta("editorBubbleMenu", "show"));
        });
      },
    }),
    [editor, enabled, onForceHide, onVisibleChange],
  );

  if (openPanel === "note" && noteDraftKey !== selectionKey) {
    setNoteDraftKey(selectionKey);
    setNoteDraft(selection?.annotation?.note ?? "");
  }

  useEffect(() => {
    if (!suggestionKey) return;

    let cancelled = false;
    void suggestWord(suggestionKey, 3).then((next) => {
      if (!cancelled) setSuggestions(next);
    });

    return () => {
      cancelled = true;
    };
  }, [suggestionKey]);

  useEffect(() => {
    if (openPanel !== "lineHeight") setLineHeightDraft(null);
  }, [openPanel]);

  useEffect(() => {
    if (dismissedKeyRef.current && dismissedKeyRef.current !== selectionKey) {
      dismissedKeyRef.current = null;
      setDismissedKey(null);
    }
  }, [selectionKey]);

  if (!selection) return null;

  function togglePanel(panel: PanelId) {
    setOpenPanel((current) => (current === panel ? null : panel));
  }

  function applyAlign(alignment: "left" | "center" | "right" | "justify") {
    const chain = editor.chain().isolateSelectionBlocks();
    if (selection?.textAlign === alignment) chain.unsetTextAlign().run();
    else chain.setTextAlign(alignment).run();
  }

  function applyLineHeight(
    value: string | null,
    options?: { addToHistory?: boolean; isolate?: boolean },
  ) {
    editor.commands.setBlockLineHeight(value, options);
  }

  function closeBubble() {
    const key = `${selection.from}:${selection.to}`;
    dismissedKeyRef.current = key;
    setDismissedKey(key);
    setOpenPanel(null);
    onForceHide?.();
    editor.view.dispatch(editor.state.tr.setMeta("editorBubbleMenu", "hide"));
  }

  function openNotePanel() {
    if (selection.from === selection.to) return;
    if (openPanel === "note") {
      setOpenPanel(null);
      return;
    }
    setNoteDraft(selection.annotation?.note ?? "");
    setNoteDraftKey(selectionKey);
    setOpenPanel("note");
    ensureSelectionAnnotation(editor, selection.annotation?.color ?? "yellow");
  }

  function saveNote() {
    saveSelectionAnnotationNote(editor, noteDraft);
    setOpenPanel(null);
  }

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="editorBubbleMenu"
      updateDelay={0}
      appendTo={() => document.body}
      getReferencedVirtualElement={getDockVirtualElement}
      options={bubbleOptions}
      shouldShow={shouldShowMenu}
      onPointerDown={keepBubblePointer}
      onMouseDown={keepBubblePointer}
      data-preserve-editor-focus=""
      className="editor-bubble-menu flex items-start gap-2 overflow-visible"
    >
      {selection.text && !openPanel ? (
        <div className="w-48 shrink-0 rounded-2xl border border-gray-900 bg-gray-950 p-3 text-white shadow-[0_8px_30px_rgb(0,0,0,0.16)]">
          <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-wide text-white/60 uppercase">
            <Sparkles className="size-3" strokeWidth={1.8} />
            Sapiente
          </p>
          <p className="mt-1.5 text-sm leading-snug font-medium">Ideias afins para esta seleção</p>
          <button
            type="button"
            onPointerDown={keepBubblePointer}
            onMouseDown={keepBubblePointer}
            onClick={() => onConsult(selection.text, selection.from, selection.to)}
            className="mt-3 w-full rounded-full bg-white px-3 py-1.5 text-xs font-medium text-gray-950 hover:bg-white/90"
          >
            Pedir sugestões
          </button>
          {selection.vocabularyToken ? (
            <button
              type="button"
              disabled={selection.inVocabulary}
              onPointerDown={keepBubblePointer}
              onMouseDown={keepBubblePointer}
              onClick={() => {
                if (!selection.vocabularyToken) return;
                addSessionVocabularyWord(editor, selection.vocabularyToken);
              }}
              className="mt-1.5 w-full rounded-full px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
            >
              {selection.inVocabulary
                ? "No vocabulário"
                : "Acrescentar ao vocabulário"}
            </button>
          ) : null}
        </div>
      ) : null}

      {openPanel ? (
        <SidePanel
          title={
            openPanel === "font"
              ? "Fonte do trecho"
              : openPanel === "size"
                ? "Tamanho"
                : openPanel === "color"
                  ? "Cor do trecho"
                  : openPanel === "lineHeight"
                    ? "Espaçamento entre linhas"
                    : openPanel === "letterSpacing"
                      ? "Espaço entre letras"
                      : openPanel === "note"
                        ? "Anotação"
                        : "Espaço do parágrafo"
          }
          className={
            openPanel === "color"
              ? "w-52"
              : openPanel === "lineHeight" || openPanel === "note"
                ? "w-64"
                : undefined
          }
        >
          {openPanel === "font" ? (
            <>
              <DropdownOption
                label="Padrão da tela"
                selected={!currentFontId}
                onClick={() => {
                  editor.chain().unsetFontFamily().run();
                  setOpenPanel(null);
                }}
              />
              {WRITING_FONTS.map((font) => (
                <DropdownOption
                  key={font.id}
                  label={font.label}
                  selected={font.id === currentFontId}
                  style={{ fontFamily: writingFontFamilyValue(font.id) }}
                  onClick={() => {
                    editor.chain().setFontFamily(writingFontFamilyValue(font.id)).run();
                    setOpenPanel(null);
                  }}
                />
              ))}
            </>
          ) : null}

          {openPanel === "size" ? (
            SELECTION_FONT_SIZES.map((size) => (
              <DropdownOption
                key={size.id}
                label={size.label}
                selected={sameStyleValue(selection.fontSize, size.value)}
                onClick={() => {
                  if (size.value) editor.chain().setFontSize(size.value).run();
                  else editor.chain().unsetFontSize().run();
                  setOpenPanel(null);
                }}
              />
            ))
          ) : null}

          {openPanel === "color" ? (
            <>
              <p className="px-2 pb-1 text-[10px] font-medium tracking-wide text-gray-400 uppercase">
                Texto
              </p>
              <SwatchRow
                colors={SELECTION_TEXT_COLORS}
                current={selection.color}
                onSelect={(value) => {
                  if (value) editor.chain().setColor(value).run();
                  else editor.chain().unsetColor().run();
                }}
              />
              <p className="mt-3 px-2 pb-1 text-[10px] font-medium tracking-wide text-gray-400 uppercase">
                Destaque
              </p>
              <SwatchRow
                colors={SELECTION_HIGHLIGHTS}
                current={selection.backgroundColor}
                onSelect={(value) => {
                  if (value) editor.chain().setBackgroundColor(value).run();
                  else editor.chain().unsetBackgroundColor().run();
                }}
              />
            </>
          ) : null}

          {openPanel === "lineHeight" ? (
            <>
              <div className="flex flex-wrap gap-1 px-1 pb-3">
                {SELECTION_LINE_HEIGHTS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      applyLineHeight(option.value);
                      setOpenPanel(null);
                    }}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                      sameStyleValue(selection.lineHeight, option.value)
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="rounded-xl bg-gray-50 px-2 py-3">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-[10px] font-medium tracking-wide text-gray-400 uppercase">
                    Livre
                  </span>
                  <span className="text-xs font-semibold text-gray-700">
                    {formatLineHeightLabel(sliderValue)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Diminuir entrelinha"
                    onClick={() =>
                      applyLineHeight(formatLineHeight(sliderValue - LINE_HEIGHT_RANGE.step))
                    }
                    className="flex size-7 items-center justify-center rounded-full text-gray-500 hover:bg-white"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <input
                    type="range"
                    min={LINE_HEIGHT_RANGE.min}
                    max={LINE_HEIGHT_RANGE.max}
                    step={LINE_HEIGHT_RANGE.step}
                    value={sliderValue}
                    aria-label="Ajustar entrelinha"
                    onInput={(event) => {
                      const next = Number(event.currentTarget.value);
                      setLineHeightDraft(next);
                      applyLineHeight(formatLineHeight(next), {
                        addToHistory: false,
                        isolate: lineHeightDraft === null,
                      });
                    }}
                    onChange={(event) => {
                      const next = Number(event.currentTarget.value);
                      setLineHeightDraft(next);
                      applyLineHeight(formatLineHeight(next), {
                        addToHistory: false,
                        isolate: false,
                      });
                    }}
                    onPointerUp={(event) => {
                      const next = Number(event.currentTarget.value);
                      setLineHeightDraft(next);
                      applyLineHeight(formatLineHeight(next), { isolate: false });
                    }}
                    onKeyUp={(event) => {
                      const next = Number(event.currentTarget.value);
                      setLineHeightDraft(next);
                      applyLineHeight(formatLineHeight(next), { isolate: false });
                    }}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-gray-900 touch-none"
                  />
                  <button
                    type="button"
                    aria-label="Aumentar entrelinha"
                    onClick={() =>
                      applyLineHeight(formatLineHeight(sliderValue + LINE_HEIGHT_RANGE.step))
                    }
                    className="flex size-7 items-center justify-center rounded-full text-gray-500 hover:bg-white"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : null}

          {openPanel === "letterSpacing"
            ? SELECTION_LETTER_SPACINGS.map((option) => (
                <DropdownOption
                  key={option.id}
                  label={option.label}
                  selected={sameStyleValue(selection.letterSpacing, option.value)}
                  onClick={() => {
                    if (option.value) editor.chain().setLetterSpacing(option.value).run();
                    else editor.chain().unsetLetterSpacing().run();
                    setOpenPanel(null);
                  }}
                />
              ))
            : null}

          {openPanel === "paragraphSpacing"
            ? SELECTION_PARAGRAPH_SPACINGS.map((option) => (
                <DropdownOption
                  key={option.id}
                  label={option.label}
                  selected={sameStyleValue(selection.paragraphSpacing, option.value)}
                  onClick={() => {
                    editor.chain().setParagraphSpacing(option.value).run();
                    setOpenPanel(null);
                  }}
                />
              ))
            : null}

          {openPanel === "note" ? (
            <div className="px-1 pb-1">
              <p className="px-1 pb-2 text-[10px] font-medium tracking-wide text-gray-400 uppercase">
                Cor
              </p>
              <AnnotationColorPills
                value={selection.annotation?.color ?? "yellow"}
                onSelect={(color) => applyAnnotationColor(editor, color)}
              />
              {selection.annotation ? (
                <button
                  type="button"
                  onClick={() => {
                    editor.commands.removeAnnotation(selection.annotation!.id);
                    setOpenPanel(null);
                  }}
                  className="mt-2 w-full rounded-full px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Remover marcação
                </button>
              ) : null}
              <textarea
                value={noteDraft}
                maxLength={ANNOTATION_NOTE_MAX_LENGTH}
                placeholder="Escreva uma anotação sobre este trecho…"
                data-allow-editor-blur
                rows={5}
                onChange={(event) => setNoteDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setOpenPanel(null);
                  }
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault();
                    saveNote();
                  }
                }}
                className="mt-3 w-full resize-y rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-700 outline-none placeholder:text-gray-400 focus:border-gray-200 focus:bg-white"
              />
              <div className="mt-2 flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setOpenPanel(null)}
                  className="rounded-full px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={saveNote}
                  className="rounded-full bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800"
                >
                  Salvar
                </button>
              </div>
            </div>
          ) : null}
        </SidePanel>
      ) : null}

      <div className="flex max-h-[calc(100vh-5.5rem)] flex-col items-center overflow-y-auto rounded-3xl border border-gray-100 bg-white/90 p-2 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-md">
        <div className="flex w-full justify-end">
          <Tooltip>
            <TooltipTrigger
              delay={200}
              aria-label="Fechar"
              onPointerDown={keepBubblePointer}
              onMouseDown={keepBubblePointer}
              onClick={closeBubble}
              className="flex size-7 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="size-3.5" strokeWidth={2.5} />
            </TooltipTrigger>
            <TooltipContent
              side="left"
              sideOffset={12}
              collisionAvoidance={bubbleTooltipCollision}
              className={bubbleTooltipClass}
            >
              Fechar
            </TooltipContent>
          </Tooltip>
        </div>

        {selection.from !== selection.to ? (
          <div className="mt-1 flex w-full flex-col items-center gap-1">
            <BubbleAction
              label={selection.annotation ? "Editar anotação" : "Criar anotação"}
              pressed={openPanel === "note" || Boolean(selection.annotation)}
              expanded={openPanel === "note"}
              onClick={openNotePanel}
            >
              <StickyNote className="size-4" strokeWidth={2.2} />
            </BubbleAction>
            {onPublishTasting ? (
              <BubbleAction
                label="Disponibilizar para degustação"
                onClick={onPublishTasting}
              >
                <BookOpenText className="size-4" strokeWidth={2.2} />
              </BubbleAction>
            ) : null}
            <div className="h-px w-10 bg-gray-200" />
          </div>
        ) : null}

        {selection.isMisspelled && visibleSuggestions.length > 0 ? (
          <div className="mt-1 flex w-full max-w-24 flex-col gap-1">
            {visibleSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() =>
                  replaceWordRange(editor, selection.from, selection.to, suggestion)
                }
                className="truncate rounded-full bg-rose-50 px-2 py-1 text-[10px] font-medium text-rose-700 hover:bg-rose-100"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-1 grid grid-cols-2 justify-items-center gap-1">
        <BubbleAction
          label={currentFont ? `Fonte: ${currentFont.label}` : "Fonte do trecho"}
          pressed={openPanel === "font"}
          expanded={openPanel === "font"}
          onClick={() => togglePanel("font")}
        >
          <Type className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label={currentSize.value ? `Tamanho ${currentSize.label}` : "Tamanho da fonte"}
          pressed={openPanel === "size"}
          expanded={openPanel === "size"}
          onClick={() => togglePanel("size")}
        >
          <ALargeSmall className="size-4" strokeWidth={2.5} />
        </BubbleAction>

        <GridDivider />

        <BubbleAction
          label="Negrito"
          shortcut="Mod-b"
          pressed={selection.bold}
          onClick={() => editor.chain().toggleBold().run()}
        >
          <Bold className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label="Itálico"
          shortcut="Mod-i"
          pressed={selection.italic}
          onClick={() => editor.chain().toggleItalic().run()}
        >
          <Italic className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label="Sublinhado"
          shortcut="Mod-u"
          pressed={selection.underline}
          onClick={() => editor.chain().toggleUnderline().run()}
        >
          <Underline className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label="Riscado"
          shortcut="Mod-Shift-s"
          pressed={selection.strike}
          onClick={() => editor.chain().toggleStrike().run()}
        >
          <Strikethrough className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label="Cor e destaque"
          pressed={Boolean(selection.color || selection.backgroundColor) || openPanel === "color"}
          expanded={openPanel === "color"}
          onClick={() => togglePanel("color")}
        >
          <Highlighter className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label="Limpar formatação"
          shortcut="Mod-m"
          onClick={() => editor.chain().clearSelectionFormatting().run()}
        >
          <RemoveFormatting className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Pincel de formato"
          pressed={selection.painterArmed}
          onClick={() => {
            if (selection.painterArmed) editor.commands.clearCopiedFormat();
            else editor.commands.copySelectionFormat();
          }}
        >
          <Paintbrush className="size-4" />
        </BubbleAction>

        <GridDivider />

        <BubbleAction
          label="Título de capítulo"
          pressed={selection.heading1}
          onClick={() => editor.chain().toggleChapterTitle().run()}
        >
          <Heading1 className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label="Subtítulo de cena"
          pressed={selection.heading2}
          onClick={() => editor.chain().toggleSceneTitle().run()}
        >
          <Heading2 className="size-4" strokeWidth={2.5} />
        </BubbleAction>
        <BubbleAction
          label={selection.from === selection.to ? "Inserir aspas" : "Citação / Bilhete"}
          pressed={selection.from !== selection.to && selection.blockquote}
          onClick={() => {
            if (selection.from === selection.to) {
              editor.chain().insertIsolatedGlyph("quote").run();
              return;
            }
            editor.chain().toggleLiteraryQuote().run();
          }}
        >
          <span className="font-serif text-base leading-none">”</span>
        </BubbleAction>
        <BubbleAction
          label={selection.from === selection.to ? "Inserir travessão" : "Transformar em diálogo"}
          pressed={selection.from !== selection.to && selection.dialogue}
          onClick={() => {
            if (selection.from === selection.to) {
              editor.chain().insertIsolatedGlyph("dash").run();
              return;
            }
            editor.chain().toggleDialogue().run();
          }}
        >
          <span className="font-serif text-lg leading-none">—</span>
        </BubbleAction>
        <BubbleAction
          label="Quebra de cena"
          onClick={() => editor.chain().insertSceneBreak().run()}
        >
          <span className="font-serif text-[11px] tracking-[0.18em]">***</span>
        </BubbleAction>
        <BubbleAction
          label="Quebra de página"
          shortcut="Mod-Enter"
          onClick={() => editor.chain().insertPageBreak().run()}
        >
          <FileOutput className="size-4" />
        </BubbleAction>

        <GridDivider />

        <BubbleAction
          label="Alinhar à esquerda"
          shortcut="Mod-Shift-l"
          pressed={!selection.textAlign || selection.textAlign === "left"}
          onClick={() => applyAlign("left")}
        >
          <AlignLeft className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Centralizar"
          shortcut="Mod-Shift-e"
          pressed={selection.textAlign === "center"}
          onClick={() => applyAlign("center")}
        >
          <AlignCenter className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Alinhar à direita"
          shortcut="Mod-Shift-r"
          pressed={selection.textAlign === "right"}
          onClick={() => applyAlign("right")}
        >
          <AlignRight className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Justificar"
          shortcut="Mod-Shift-j"
          pressed={selection.textAlign === "justify"}
          onClick={() => applyAlign("justify")}
        >
          <AlignJustify className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Diminuir recuo"
          shortcut="Shift-Tab"
          onClick={() => editor.chain().outdentSelection().run()}
        >
          <ListIndentDecrease className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Aumentar recuo"
          shortcut="Tab"
          onClick={() => editor.chain().indentSelection().run()}
        >
          <ListIndentIncrease className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Recuo de primeira linha"
          pressed={Boolean(selection.firstLineIndent)}
          onClick={() => editor.chain().toggleFirstLineIndent().run()}
        >
          <IndentIncrease className="size-4" />
        </BubbleAction>

        <GridDivider />

        <BubbleAction
          label={
            parsedLineHeight
              ? `Entrelinha ${formatLineHeightLabel(parsedLineHeight)}`
              : "Entrelinha"
          }
          pressed={openPanel === "lineHeight"}
          expanded={openPanel === "lineHeight"}
          onClick={() => togglePanel("lineHeight")}
        >
          <AlignVerticalSpaceAround className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Espaço entre letras"
          pressed={openPanel === "letterSpacing"}
          expanded={openPanel === "letterSpacing"}
          onClick={() => togglePanel("letterSpacing")}
        >
          <UnfoldHorizontal className="size-4" />
        </BubbleAction>
        <BubbleAction
          label="Espaço do parágrafo"
          pressed={openPanel === "paragraphSpacing"}
          expanded={openPanel === "paragraphSpacing"}
          onClick={() => togglePanel("paragraphSpacing")}
        >
          <Rows3 className="size-4" />
        </BubbleAction>
        <Tooltip>
          <TooltipTrigger
            delay={200}
            aria-label="Preferências de estilo"
            onPointerDown={keepBubblePointer}
            onMouseDown={keepBubblePointer}
            onClick={onOpenStyle}
            className="flex size-9 items-center justify-center rounded-full bg-black text-white shadow-sm transition-colors hover:bg-gray-800"
          >
            <Settings2 className="size-4" />
          </TooltipTrigger>
          <TooltipContent
            side="left"
            sideOffset={12}
            collisionAvoidance={bubbleTooltipCollision}
            className={bubbleTooltipClass}
          >
            Preferências de estilo
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            delay={200}
            aria-label={selection.text ? "Ideias afins" : "Selecione um trecho para consultar"}
            aria-disabled={!selection.text}
            disabled={!selection.text}
            onPointerDown={keepBubblePointer}
            onMouseDown={keepBubblePointer}
            onClick={() => {
              if (!selection.text) return;
              onConsult(selection.text, selection.from, selection.to);
            }}
            className={cn(
              selection.text
                ? "flex size-9 items-center justify-center rounded-full bg-gray-950 text-white shadow-sm transition-colors hover:bg-gray-800"
                : "flex size-9 items-center justify-center rounded-full bg-gray-50 text-gray-600 transition-colors",
              !selection.text && "cursor-not-allowed opacity-35 hover:bg-gray-50",
            )}
          >
            {selection.text ? (
              <Sparkles className="size-4" strokeWidth={1.8} />
            ) : (
              <BookOpenText className="size-4" />
            )}
          </TooltipTrigger>
          <TooltipContent
            side="left"
            sideOffset={12}
            collisionAvoidance={bubbleTooltipCollision}
            className={bubbleTooltipClass}
          >
            {selection.text ? "Ideias afins" : "Selecione um trecho"}
          </TooltipContent>
        </Tooltip>
        </div>
      </div>
    </BubbleMenu>
  );
}

function GridDivider() {
  return <div className="col-span-2 my-0.5 h-px bg-gray-200" />;
}

function SidePanel({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "w-56 max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-2xl border border-gray-100 bg-white/95 p-2 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-md",
        className,
      )}
    >
      <p className="px-2 pt-1 pb-2 text-[10px] font-medium tracking-wide text-gray-400 uppercase">
        {title}
      </p>
      {children}
    </div>
  );
}

function DropdownOption({
  label,
  selected,
  onClick,
  style,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  style?: { fontFamily: string };
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "block w-full rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-gray-50",
        selected && "bg-gray-100",
      )}
      style={style}
    >
      {label}
    </button>
  );
}

function SwatchRow({
  colors,
  current,
  onSelect,
}: {
  colors: readonly { id: string; label: string; value: string | null }[];
  current: string | null;
  onSelect: (value: string | null) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 px-2 pb-1">
      {colors.map((color) => (
        <button
          key={color.id}
          type="button"
          aria-label={color.label}
          title={color.label}
          onClick={() => onSelect(color.value)}
          className={cn(
            "size-6 rounded-full border border-black/10",
            sameStyleValue(current, color.value) && "ring-2 ring-black/40 ring-offset-1",
            !color.value && "bg-[conic-gradient(#e5e7eb_0_25%,#fff_0_50%,#e5e7eb_0_75%,#fff_0)]",
          )}
          style={color.value ? { backgroundColor: color.value } : undefined}
        />
      ))}
    </div>
  );
}

function BubbleAction({
  label,
  shortcut,
  pressed,
  expanded,
  disabled,
  onClick,
  children,
}: {
  label: string;
  shortcut?: string;
  pressed?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const tooltip = withShortcut(label, shortcut);
  return (
    <Tooltip>
      <TooltipTrigger
        delay={200}
        aria-label={tooltip}
        aria-pressed={pressed}
        aria-expanded={expanded}
        aria-disabled={disabled}
        disabled={disabled}
        onPointerDown={keepBubblePointer}
        onMouseDown={keepBubblePointer}
        onClick={() => {
          if (disabled) return;
          onClick();
        }}
        className={cn(
          iconButtonClass,
          pressed && "bg-gray-200 text-black",
          disabled && "cursor-not-allowed opacity-35 hover:bg-gray-100",
        )}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent
        side="left"
        sideOffset={12}
        collisionAvoidance={bubbleTooltipCollision}
        className={bubbleTooltipClass}
      >
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

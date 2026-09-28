"use client";

import type { ReactNode } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic } from "lucide-react";
import { cn } from "@/lib/utils";

export function SynopsisField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (html: string) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
        blockquote: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        strike: false,
        link: false,
        underline: false,
        listKeymap: false,
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        id,
        class:
          "min-h-36 px-4 py-3 text-sm leading-relaxed text-ink outline-none [&_p+p]:mt-3 [&_strong]:font-semibold",
        "aria-label": "Sinopse comercial",
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.getHTML());
    },
  });

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-ink/15 bg-white/80">
        <div className="flex items-center gap-1 border-b border-ink/10 px-2 py-1.5">
          <FormatButton
            label="Negrito"
            active={Boolean(editor?.isActive("bold"))}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold className="size-3.5" strokeWidth={2.2} />
          </FormatButton>
          <FormatButton
            label="Itálico"
            active={Boolean(editor?.isActive("italic"))}
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic className="size-3.5" strokeWidth={2.2} />
          </FormatButton>
          <span className="ml-2 hidden text-[11px] text-ink/45 sm:inline">
            Negrito para destaques, itálico para citações
          </span>
        </div>
        {editor ? (
          <EditorContent editor={editor} />
        ) : (
          <div className="min-h-36" />
        )}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink/50 sm:hidden">
        Negrito para destaques, itálico para citações.
      </p>
    </div>
  );
}

function FormatButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg text-ink/70 transition hover:bg-ink/5 disabled:opacity-40",
        active && "bg-ink/10 text-ink",
      )}
    >
      {children}
    </button>
  );
}

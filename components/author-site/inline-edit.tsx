"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Camera, Loader2 } from "lucide-react";
import { compressSiteImage } from "@/lib/author-site/compress-site-image";
import type { SiteImagePreset } from "@/lib/author-site/site-image";
import { cn } from "@/lib/utils";

type InlineTag = "h1" | "h2" | "h3" | "h4" | "p" | "span";

export function InlineText({
  as: Tag,
  value,
  onChange,
  isEditing,
  className,
  hoverClass,
  singleLine = false,
  style,
}: {
  as: InlineTag;
  value: string;
  onChange: (value: string) => void;
  isEditing: boolean;
  className?: string;
  hoverClass?: string;
  singleLine?: boolean;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || document.activeElement === node) return;
    if (node.innerText !== value) {
      node.innerText = value;
    }
  }, [value]);

  function readValue(node: HTMLElement) {
    const text = node.innerText.replace(/\u00a0/g, " ");
    if (singleLine) return text.replace(/\s+/g, " ").trim();
    return text.replace(/\n{3,}/g, "\n\n").trim();
  }

  function handleInput(event: FormEvent<HTMLElement>) {
    onChange(readValue(event.currentTarget));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (singleLine && event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLElement>) {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    const clean = singleLine ? text.replace(/\s+/g, " ") : text;
    document.execCommand("insertText", false, clean);
  }

  return (
    <Tag
      ref={ref as never}
      contentEditable={isEditing}
      suppressContentEditableWarning
      spellCheck={isEditing}
      role={isEditing ? "textbox" : undefined}
      aria-multiline={isEditing ? !singleLine : undefined}
      className={cn(
        "rounded-sm outline-none text-inherit",
        isEditing &&
          cn("min-h-[1.2em] min-w-[3ch] cursor-text", hoverClass ?? "hover:bg-black/5"),
        className,
      )}
      style={{ color: "inherit", ...style }}
      onInput={handleInput}
      onBlur={(event) => onChange(readValue(event.currentTarget))}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
    />
  );
}

export function ImageSlot({
  src,
  alt,
  isEditing,
  onChange,
  className,
  imageClassName,
  fallback,
  grayscale = false,
  objectFit = "cover",
  preset = "photo",
}: {
  src: string;
  alt: string;
  isEditing: boolean;
  onChange: (url: string) => void;
  className?: string;
  imageClassName?: string;
  fallback: string;
  grayscale?: boolean;
  objectFit?: "cover" | "contain";
  preset?: SiteImagePreset;
}) {
  const [busy, setBusy] = useState(false);

  async function handleFile(file?: File) {
    if (!file || !file.type.startsWith("image/") || busy) return;
    setBusy(true);
    try {
      const url =
        file.type === "image/svg+xml"
          ? await readImageFile(file)
          : await compressSiteImage(file, preset);
      if (url) onChange(url);
    } catch {
      // keep the current image instead of storing the raw file
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("group relative overflow-hidden bg-black/10", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={cn(
            "size-full",
            objectFit === "contain" ? "object-contain" : "object-cover",
            grayscale && "grayscale",
            imageClassName,
          )}
        />
      ) : (
        <span className="flex size-full items-center justify-center bg-[#2a2724] text-3xl font-medium text-[#f3efe2]">
          {fallback}
        </span>
      )}
      {isEditing ? (
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-white transition",
            busy ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          )}
        >
          {busy ? (
            <Loader2 className="pointer-events-none size-5 animate-spin" />
          ) : (
            <Camera className="pointer-events-none size-5" strokeWidth={1.6} />
          )}
          <span className="pointer-events-none mt-2 text-[10px] font-medium tracking-[0.18em] uppercase">
            {busy ? "Otimizando…" : "Alterar Imagem"}
          </span>
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            aria-label={`Alterar imagem: ${alt}`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void handleFile(file);
            }}
            className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-wait"
          />
        </div>
      ) : null}
    </div>
  );
}

export function EditableLink({
  href,
  isEditing,
  onChange,
  className,
  children,
  inputClassName,
}: {
  href: string;
  isEditing: boolean;
  onChange: (value: string) => void;
  className?: string;
  children: string;
  inputClassName?: string;
}) {
  if (isEditing) {
    return (
      <div className="flex flex-col items-center gap-2">
        <span className={className}>{children}</span>
        <input
          type="url"
          value={href}
          placeholder="URL (opcional)"
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            "w-full max-w-xs border-b border-current/40 bg-transparent px-1 py-1 text-center text-xs tracking-wide outline-none",
            inputClassName,
          )}
        />
      </div>
    );
  }

  if (!href.trim()) {
    return <span className={className}>{children}</span>;
  }

  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  );
}

export function OptionalUrlField({
  href,
  isEditing,
  onChange,
  className,
}: {
  href: string;
  isEditing: boolean;
  onChange: (value: string) => void;
  className?: string;
}) {
  if (!isEditing) return null;

  return (
    <input
      type="url"
      value={href}
      placeholder="URL (opcional)"
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        "mt-2 w-full max-w-xs border-b border-current/40 bg-transparent px-1 py-1 text-center text-[11px] tracking-wide outline-none",
        className,
      )}
    />
  );
}

export function BookAnchor({
  href,
  isEditing,
  className,
  children,
}: {
  href: string;
  isEditing: boolean;
  className?: string;
  children: ReactNode;
}) {
  if (isEditing || !href.trim()) {
    return <div className={className}>{children}</div>;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}

function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

"use client";

import { X } from "lucide-react";
import { REPLY_GIF_MAX_BYTES } from "@/lib/communities/limits";
import { dashboardScroller } from "@/lib/navigation/place";
import { replyGifSrc } from "@/lib/communities/paths";

export function ReplyGif({ replyId, updatedAt }: { replyId: string; updatedAt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={replyGifSrc(replyId, updatedAt)}
      alt="GIF"
      className="mt-3 max-h-80 max-w-full rounded-2xl"
    />
  );
}

export function ReplyGifField({
  gif,
  disabled,
  onChange,
  onError,
}: {
  gif: string | null;
  disabled: boolean;
  onChange: (gif: string | null) => void;
  onError: (message: string) => void;
}) {
  return (
    <div className="mt-3">
      {gif ? (
        <div className="relative inline-block max-w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={gif} alt="GIF selecionado" className="max-h-48 max-w-full rounded-2xl" />
          <button
            type="button"
            aria-label="Remover GIF"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink disabled:opacity-40"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          pickGifFile((file) => {
            void readGifFile(file).then(onChange).catch((caught: unknown) => {
              onError(
                caught instanceof Error ? caught.message : "Não foi possível ler este GIF.",
              );
            });
          })
        }
        className="mt-2 inline-flex h-9 items-center rounded-full border border-ink/15 bg-white/80 px-3 text-xs font-semibold tracking-wide text-ink/70 disabled:opacity-40"
      >
        GIF
      </button>
    </div>
  );
}

function pickGifFile(onFile: (file: File) => void) {
  const scroller = dashboardScroller();
  const savedTop = scroller?.scrollTop ?? 0;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/gif,.gif";
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  input.style.position = "fixed";
  input.style.top = "0";
  input.style.left = "0";
  input.style.width = "1px";
  input.style.height = "1px";
  input.style.opacity = "0";
  input.style.pointerEvents = "none";
  document.body.appendChild(input);

  let settled = false;
  let leftPage = false;
  const finish = (file?: File) => {
    if (settled) return;
    settled = true;
    input.remove();
    window.removeEventListener("blur", onWindowBlur);
    window.removeEventListener("focus", onWindowFocus);
    releasePickerSpace(savedTop);
    if (file) onFile(file);
  };

  const onWindowBlur = () => {
    leftPage = true;
  };
  const onWindowFocus = () => {
    if (!leftPage) return;
    window.setTimeout(() => {
      if (!settled) finish(input.files?.[0]);
    }, 200);
  };

  input.addEventListener("change", () => {
    finish(input.files?.[0]);
  });
  input.addEventListener("cancel", () => finish());
  window.addEventListener("blur", onWindowBlur);
  window.addEventListener("focus", onWindowFocus);
  input.click();
}

function releasePickerSpace(savedTop: number) {
  const scroller = dashboardScroller();
  const apply = () => {
    document.documentElement.style.removeProperty("height");
    document.documentElement.style.removeProperty("min-height");
    document.body.style.removeProperty("height");
    document.body.style.removeProperty("min-height");
    window.scrollTo(0, 0);
    if (!scroller) return;
    scroller.style.removeProperty("padding-bottom");
    scroller.style.removeProperty("min-height");
    scroller.style.removeProperty("height");
    const previous = scroller.style.overflow;
    scroller.style.overflow = "hidden";
    void scroller.offsetHeight;
    scroller.style.overflow = previous;
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    scroller.scrollTop = Math.min(savedTop, max);
  };
  apply();
  requestAnimationFrame(apply);
  window.setTimeout(apply, 250);
}

function readGifFile(file: File) {
  const namedGif = file.name.toLowerCase().endsWith(".gif");
  if (file.type !== "image/gif" && !namedGif) {
    return Promise.reject(new Error("Escolha um arquivo GIF."));
  }
  if (file.size > REPLY_GIF_MAX_BYTES) {
    return Promise.reject(new Error("Este GIF é grande demais. O limite é 1,5 MB."));
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string" || !result.startsWith("data:image/gif")) {
        reject(new Error("Escolha um arquivo GIF."));
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error("Não foi possível ler este GIF."));
    reader.readAsDataURL(file);
  });
}

"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useWorkspace } from "@/components/editor/workspace-provider";

type BookPreviewProps = {
  html: string;
  text: string;
};

export function BookPreview({ html, text }: BookPreviewProps) {
  const { setMode } = useWorkspace();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMode("write");
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setMode]);

  const content = html.trim() && html !== "<p></p>" ? html : null;
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative h-[min(72vh,32rem)] w-[min(92vw,50rem)] overflow-hidden rounded-md border border-[#d3c5a3] bg-[#f4ecd8] shadow-2xl">
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-8 -ml-4 bg-gradient-to-r from-transparent via-black/10 to-transparent" />

        <div className="book-spread h-full overflow-y-auto px-10 py-10 text-justify text-[15px] leading-7 text-gray-800">
          {content ? (
            <div dangerouslySetInnerHTML={{ __html: content }} />
          ) : paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 16)}`}>{paragraph}</p>
            ))
          ) : (
            <p className="text-gray-500 italic">Ainda não há texto neste documento.</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMode("write")}
          className="absolute top-3 right-3 z-20 rounded-full p-1.5 text-gray-500 transition-colors hover:bg-black/5 hover:text-black"
          aria-label="Fechar modo livro"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

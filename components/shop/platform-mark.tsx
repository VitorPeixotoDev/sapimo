import { MessageCircle } from "lucide-react";
import type { ShopChannelKind } from "@/lib/shop/channels";
import { cn } from "@/lib/utils";

const MARKS: Record<
  ShopChannelKind,
  { letters: string; className: string }
> = {
  amazon_kindle: { letters: "K", className: "bg-[#232f3e] text-[#ff9900]" },
  amazon_fisico: { letters: "A", className: "bg-[#232f3e] text-white" },
  kobo: { letters: "Ko", className: "bg-[#bf0000] text-white" },
  google_play: { letters: "▶", className: "bg-white text-[#188038] ring-1 ring-ink/10" },
  apple_books: { letters: "AB", className: "bg-black text-white" },
  uiclap: { letters: "U", className: "bg-[#163a5f] text-white" },
  clube_de_autores: { letters: "CA", className: "bg-[#c45c26] text-white" },
  autografado: { letters: "", className: "bg-[#128C7E] text-white" },
};

export function PlatformMark({
  kind,
  className,
}: {
  kind: ShopChannelKind;
  className?: string;
}) {
  const mark = MARKS[kind];
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tracking-tight",
        mark.className,
        className,
      )}
    >
      {kind === "autografado" ? (
        <MessageCircle className="size-4" strokeWidth={1.8} />
      ) : (
        mark.letters
      )}
    </span>
  );
}

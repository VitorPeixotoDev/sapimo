"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import {
  getDesktopInstallServerSnapshot,
  getDesktopInstallSnapshot,
  promptDesktopInstall,
  subscribeDesktopInstall,
} from "@/lib/pwa/desktop-install";
import { cn } from "@/lib/utils";

const SAFARI_HINT =
  "No menu Arquivo do Safari, escolha Adicionar ao Dock. O Sapimo abre numa janela própria, com o ícone no Dock.";

export function DesktopInstallControl({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "toolbar";
}) {
  const install = useSyncExternalStore(
    subscribeDesktopInstall,
    getDesktopInstallSnapshot,
    getDesktopInstallServerSnapshot,
  );
  const [hintOpen, setHintOpen] = useState(false);
  const hintId = useId();

  if (install.installed || (!install.canPrompt && !install.safari)) return null;

  if (install.safari) {
    return variant === "toolbar" ? (
      <SafariToolbar hintId={hintId} open={hintOpen} onToggle={() => setHintOpen((open) => !open)} />
    ) : (
      <SafariSidebar hintId={hintId} open={hintOpen} onToggle={() => setHintOpen((open) => !open)} />
    );
  }

  if (variant === "toolbar") {
    return (
      <button
        type="button"
        aria-label="Instalar Sapimo na área de trabalho"
        title="Instalar Sapimo na área de trabalho"
        onClick={() => void promptDesktopInstall()}
        className="hidden size-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 hover:text-ink lg:inline-flex"
      >
        <Download className="size-4" strokeWidth={1.6} />
      </button>
    );
  }

  return (
    <div className="hidden px-6 pb-6 sm:px-7 lg:block">
      <button
        type="button"
        onClick={() => void promptDesktopInstall()}
        className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-white/50 bg-white/50 px-3.5 py-3 text-left shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
      >
        <Download className="size-4 shrink-0 text-ink/70" strokeWidth={1.6} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-ink">Instalar Sapimo</span>
          <span className="block truncate text-[11px] text-ink/50">Atalho na área de trabalho</span>
        </span>
      </button>
    </div>
  );
}

function SafariSidebar({
  hintId,
  open,
  onToggle,
}: {
  hintId: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="hidden px-6 pb-6 sm:px-7 lg:block">
      {open ? (
        <p id={hintId} className="mb-2 rounded-2xl border border-white/50 bg-white/70 px-3.5 py-3 text-xs leading-relaxed text-ink/70">
          {SAFARI_HINT}
        </p>
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? hintId : undefined}
        onClick={onToggle}
        className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-white/50 bg-white/50 px-3.5 py-3 text-left shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
      >
        <Download className="size-4 shrink-0 text-ink/70" strokeWidth={1.6} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-ink">Adicionar ao Dock</span>
          <span className="block truncate text-[11px] text-ink/50">Janela própria no Mac</span>
        </span>
      </button>
    </div>
  );
}

function SafariToolbar({
  hintId,
  open,
  onToggle,
}: {
  hintId: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative hidden lg:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? hintId : undefined}
        aria-label="Como adicionar o Sapimo ao Dock"
        title="Adicionar ao Dock"
        onClick={onToggle}
        className={cn(
          "inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-white/50 text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 hover:text-ink",
          open && "bg-white/80 text-ink",
        )}
      >
        <Download className="size-4" strokeWidth={1.6} />
      </button>
      {open ? (
        <p
          id={hintId}
          className="absolute top-full right-0 z-50 mt-2 w-72 rounded-2xl border border-white/60 bg-white/95 px-3.5 py-3 text-xs leading-relaxed text-ink/70 shadow-lg shadow-black/10"
        >
          {SAFARI_HINT}
        </p>
      ) : null}
    </div>
  );
}

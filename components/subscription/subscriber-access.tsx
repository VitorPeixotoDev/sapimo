"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type SubscriberAccessValue = {
  subscriberAuthors: boolean;
  openPaywall: () => void;
};

const SubscriberAccessContext = createContext<SubscriberAccessValue | null>(null);

const lockedAccess: SubscriberAccessValue = {
  subscriberAuthors: false,
  openPaywall: () => undefined,
};

export function SubscriberAccessProvider({
  subscriberAuthors,
  initialOpen = false,
  children,
}: {
  subscriberAuthors: boolean;
  initialOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const openPaywall = useCallback(() => {
    if (!subscriberAuthors) setOpen(true);
  }, [subscriberAuthors]);

  useEffect(() => {
    if (initialOpen && !subscriberAuthors) setOpen(true);
  }, [initialOpen, subscriberAuthors]);

  return (
    <SubscriberAccessContext.Provider value={{ subscriberAuthors, openPaywall }}>
      {children}
      <SubscriberPaywallDialog open={open} onClose={() => setOpen(false)} />
    </SubscriberAccessContext.Provider>
  );
}

export function useSubscriberAccess() {
  return useContext(SubscriberAccessContext) ?? lockedAccess;
}

export function OpenSubscriberPaywall() {
  const { openPaywall } = useSubscriberAccess();

  useEffect(() => {
    openPaywall();
  }, [openPaywall]);

  return null;
}

export function SubscriberPaywallLabel({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full bg-[#f3e2b0] px-1.5 py-0.5 text-[9px] font-medium tracking-[0.12em] text-[#6f4e12] uppercase",
        className,
      )}
    >
      Assinatura
    </span>
  );
}

function SubscriberPaywallDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full max-w-md rounded-3xl border border-white/70 bg-paper p-6 text-ink shadow-[0_24px_60px_rgba(35,36,33,0.18)]"
      >
        <h2 id={titleId} className="text-lg font-medium tracking-tight">
          Assinatura de autor
        </h2>
        <div data-subscriber-paywall-body className="mt-3">
          <p className="text-sm leading-relaxed text-ink/70">
            Esta funcionalidade só será liberada via pagamento.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 inline-flex h-10 items-center justify-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper"
        >
          Fechar
        </button>
      </div>
    </div>,
    document.body,
  );
}

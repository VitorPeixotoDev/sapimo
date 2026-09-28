"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";

export function ShopBookClose() {
  const router = useRouter();

  function close() {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }

  return (
    <button
      type="button"
      onClick={close}
      aria-label="Fechar"
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink"
    >
      <X className="size-5" strokeWidth={1.6} />
    </button>
  );
}

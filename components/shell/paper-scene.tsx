import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PaperScene({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <main className="relative min-h-dvh bg-linear-to-br from-paper via-paper to-ink/20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 left-[16%] size-80 rounded-full bg-ink/10 blur-3xl" />
        <div className="absolute -bottom-20 right-[10%] size-96 rounded-full bg-white/70 blur-3xl" />
        <div className="absolute top-1/3 right-1/3 size-64 rounded-full bg-ink/10 blur-3xl" />
      </div>

      <section
        className={cn(
          "relative z-10 mx-auto flex min-h-dvh w-full items-stretch",
          className,
        )}
      >
        {children}
      </section>
    </main>
  );
}

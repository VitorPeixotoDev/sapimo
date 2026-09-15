export function NavigationSkeleton({
  variant = "editor",
}: {
  variant?: "editor" | "trama" | "dashboard";
}) {
  if (variant === "dashboard") {
    return (
      <div
        aria-busy
        aria-label="Carregando"
        className="flex h-dvh w-full flex-col overflow-hidden bg-paper md:flex-row"
      >
        <aside className="flex w-full shrink-0 flex-col gap-3 p-6 md:h-full md:w-72 md:border-r md:border-white/40">
          <Pulse className="h-16 w-full rounded-3xl" />
          <Pulse className="h-16 w-full rounded-2xl" />
          <Pulse className="h-16 w-full rounded-2xl" />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-8">
          <Pulse className="h-7 w-40 rounded-xl" />
          <Pulse className="h-4 w-64 rounded-lg" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Pulse className="h-28 rounded-3xl" />
            <Pulse className="h-28 rounded-3xl" />
            <Pulse className="h-28 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "trama") {
    return (
      <div
        aria-busy
        aria-label="Carregando"
        className="flex h-dvh w-full overflow-hidden bg-linear-to-br from-paper via-paper to-ink/20"
      >
        <aside className="flex w-72 shrink-0 flex-col gap-3 border-r border-white/40 bg-white/50 p-6">
          <Pulse className="h-3 w-16 rounded-md" />
          <Pulse className="mt-2 h-8 w-full rounded-xl" />
          <Pulse className="mt-4 h-6 w-20 rounded-md" />
          <Pulse className="h-24 w-full rounded-3xl" />
          <Pulse className="h-24 w-full rounded-3xl" />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-14 items-center gap-3 border-b border-white/40 px-3">
            <Pulse className="h-4 w-28 rounded-md" />
            <Pulse className="ml-auto h-10 w-40 rounded-2xl" />
          </div>
          <div className="relative min-h-0 flex-1 p-8">
            <Pulse className="h-14 w-56 rounded-2xl" />
            <div className="mt-16 flex gap-6">
              <Pulse className="h-40 w-64 rounded-3xl" />
              <Pulse className="h-40 w-64 rounded-3xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-busy
      aria-label="Carregando"
      className="bg-background flex h-screen overflow-hidden"
    >
      <aside className="border-border bg-sidebar flex w-64 shrink-0 flex-col gap-3 border-r px-4 py-4">
        <div className="flex items-center gap-2">
          <Pulse className="size-9 rounded-2xl" />
          <Pulse className="h-3 w-16 rounded-md" />
        </div>
        <Pulse className="mt-2 h-8 w-full rounded-lg" />
        <Pulse className="h-6 w-full rounded-md" />
        <Pulse className="h-6 w-5/6 rounded-md" />
        <Pulse className="h-6 w-2/3 rounded-md" />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-border flex h-12 items-center gap-3 border-b px-3">
          <Pulse className="size-9 rounded-2xl" />
          <Pulse className="h-4 w-48 rounded-md" />
        </div>
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-8 pt-16">
          <Pulse className="h-4 w-2/3 rounded-md" />
          <Pulse className="h-4 w-full rounded-md" />
          <Pulse className="h-4 w-5/6 rounded-md" />
          <Pulse className="h-4 w-3/4 rounded-md" />
          <Pulse className="mt-4 h-4 w-full rounded-md" />
          <Pulse className="h-4 w-2/3 rounded-md" />
        </div>
      </div>
    </div>
  );
}

function Pulse({ className }: { className: string }) {
  return <div className={`animate-pulse bg-ink/10 ${className}`} />;
}

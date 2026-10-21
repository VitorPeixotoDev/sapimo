import Link from "next/link";

export function AuthorSiteFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-white px-4 py-8 text-neutral-800">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-4 sm:flex-row">
        <Link href="/" aria-label="Ir para a Sapimo" className="inline-flex items-center">
          <img
            src="/Sapimo._logo_header.png"
            alt="Sapimo"
            draggable={false}
            className="h-14 w-auto"
          />
        </Link>
        <Link
          href="/"
          className="text-sm font-medium tracking-wide text-neutral-700 underline-offset-4 transition hover:text-neutral-950 hover:underline"
        >
          Ir para a plataforma
        </Link>
      </div>
    </footer>
  );
}

import Link from "next/link";

export default function PublicAuthorSiteNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-16 text-center">
      <p className="text-muted-foreground text-sm tracking-wide uppercase">
        SAPIMO
      </p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight">
        Página não encontrada
      </h1>
      <p className="text-muted-foreground mt-3 text-sm">
        Este autor ainda não publicou uma página, ou o endereço mudou.
      </p>
      <Link
        href="/"
        className="text-foreground mt-8 text-sm underline underline-offset-4"
      >
        Ir para o início
      </Link>
    </main>
  );
}

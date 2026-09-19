import Link from "next/link";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";

export default function EditorNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-16 text-center">
      <p className="text-muted-foreground text-sm tracking-wide uppercase">
        SAPIMO
      </p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight">
        Documento não encontrado
      </h1>
      <p className="text-muted-foreground mt-3 text-sm">
        Esse texto não existe ou não pertence à sua conta.
      </p>
      <Link
        href={ORIGINAIS_HREF}
        className="text-foreground mt-8 text-sm underline underline-offset-4"
      >
        Voltar aos seus documentos
      </Link>
    </main>
  );
}

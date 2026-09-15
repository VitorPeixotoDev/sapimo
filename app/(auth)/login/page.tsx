import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const { callbackUrl } = await searchParams;
  const redirectTo =
    typeof callbackUrl === "string" &&
    callbackUrl.startsWith("/") &&
    !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/";

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <p className="text-muted-foreground text-sm tracking-wide uppercase">
        SAPIMO
      </p>
      <h1 className="mt-1 text-2xl font-medium tracking-tight">Entrar</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        Use sua conta Google para acessar seus documentos.
      </p>
      <div className="mt-8">
        <GoogleSignInButton callbackUrl={redirectTo} />
      </div>
    </main>
  );
}

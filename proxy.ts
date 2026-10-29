import { NextResponse } from "next/server";
import { auth } from "@/auth";

function isLoginPath(pathname: string) {
  return pathname === "/login" || pathname.startsWith("/login/");
}

function isPublicPath(pathname: string) {
  return (
    pathname === "/" ||
    isLoginPath(pathname) ||
    pathname === "/autor" ||
    pathname.startsWith("/autor/") ||
    pathname.startsWith("/livro/") ||
    pathname.startsWith("/api/avatar/") ||
    pathname.startsWith("/api/loja/capa/")
  );
}

function safeCallbackUrl(pathname: string) {
  if (pathname === "/" || !pathname.startsWith("/") || pathname.startsWith("//")) {
    return null;
  }
  return pathname;
}

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublic = isPublicPath(pathname);
  const isApi = pathname.startsWith("/api/");

  if (req.auth) {
    if (isLoginPath(pathname)) {
      return NextResponse.redirect(new URL("/", req.nextUrl.origin));
    }
    return NextResponse.next();
  }

  if (isPublic) {
    return NextResponse.next();
  }

  if (isApi) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const loginUrl = new URL("/login", req.nextUrl.origin);
  const callbackUrl = safeCallbackUrl(pathname);
  if (callbackUrl) {
    loginUrl.searchParams.set("callbackUrl", callbackUrl);
  }

  return NextResponse.redirect(loginUrl);
});

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sw\\.js|offline\\.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

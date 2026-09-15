import { NextResponse } from "next/server";
import { auth } from "@/auth";

function isPublicPath(pathname: string) {
  return pathname === "/login" || pathname.startsWith("/login/");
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
    if (isPublic) {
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
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

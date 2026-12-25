import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const { pathname } = request.nextUrl;

  // 1. If authenticated and accessing login/register, redirect to home
  if (token && (pathname.startsWith("/auth/login") || pathname.startsWith("/auth/register"))) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // 2. If not authenticated and accessing protected routes, redirect to login
  const isProtectedRoute = [
    "/dashboard",
    "/admin",
    "/users",
    "/orders",
    "/cart",
    "/checkout",
    "/profile",
    "/payments",
    "/settings",
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (!token && isProtectedRoute) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/auth/:path*",
    "/dashboard/:path*",
    "/admin/:path*",
    "/users/:path*",
    "/orders/:path*",
    "/cart/:path*",
    "/checkout/:path*",
    "/profile/:path*",
    "/payments/:path*",
    "/settings/:path*",
  ],
};

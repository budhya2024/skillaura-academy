import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";

const COOKIE_NAME = "skillaura_session";

function getSessionUser(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const user = getSessionUser(req);

  // Define protected route prefixes
  const studentRoutes = ["/admin"];
  const superAdminRoutes = ["/super-admin"];
  const authRoutes = ["/login"];

  // Check if path matches a protected prefix
  const isStudentRoute = studentRoutes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isSuperAdminRoute =
    superAdminRoutes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isAuthRoute = authRoutes.includes(pathname);

  // Redirect authenticated users away from login
  if (isAuthRoute && user) {
    const redirectTo = user.role === "super_admin" ? "/super-admin" : "/admin";
    return NextResponse.redirect(new URL(redirectTo, req.url));
  }

  // Protect student routes
  if (isStudentRoute && !user) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Protect super-admin routes (must be super_admin role)
  if (isSuperAdminRoute) {
    if (!user) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (user.role !== "super_admin") {
      // Student trying to access super-admin -> redirect to student dashboard
      return NextResponse.redirect(new URL("/admin", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/super-admin/:path*",
    "/login",
  ],
};

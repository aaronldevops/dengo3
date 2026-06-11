import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  if (pathname.startsWith("/admin") || pathname.startsWith("/volunteer")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  if (pathname.startsWith("/admin")) {
    const role = session?.user?.role;
    if (role !== "ADMIN" && role !== "COORDINATOR") {
      return NextResponse.redirect(new URL("/volunteer/dashboard", req.url));
    }
  }

  if (pathname.startsWith("/volunteer")) {
    const role = session?.user?.role;
    if (role === "ADMIN" || role === "COORDINATOR") {
      return NextResponse.redirect(new URL("/admin/dashboard", req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/volunteer/:path*"],
};

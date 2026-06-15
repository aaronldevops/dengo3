import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

// 後台路徑 → 可進入的權限（任一即可；編輯權限含檢視）
const ADMIN_PERM_PATHS: { prefix: string; perms: string[] }[] = [
  { prefix: "/admin/inventory", perms: ["inventory", "inventory_edit"] },
  { prefix: "/admin/announcements", perms: ["announcements"] },
  { prefix: "/admin/volunteers", perms: ["volunteers"] },
];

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
    const isAdmin = role === "ADMIN" || role === "COORDINATOR";
    if (!isAdmin) {
      // 授權志工：只放行其持有權限對應的後台路徑（樂觀檢查；實際授權由 layout/API 以即時 DB 把關）
      // 問答管理（/admin/volunteers/qa）為獨立功能，不屬於「志工清單」權限範圍
      const perms = session?.user?.permissions ?? [];
      const isVolunteersQa = pathname.startsWith("/admin/volunteers/qa");
      const allowed = !isVolunteersQa && ADMIN_PERM_PATHS.some(p => pathname.startsWith(p.prefix) && p.perms.some(perm => perms.includes(perm)));
      if (!allowed) {
        return NextResponse.redirect(new URL("/volunteer/dashboard", req.url));
      }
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

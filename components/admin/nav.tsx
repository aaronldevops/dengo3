"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, BedDouble, Calendar, Package, Megaphone, Car, BarChart3, LogOut, UsersRound, MessageSquare, Stethoscope, Menu, X, ArrowLeft } from "lucide-react";

const links = [
  { href: "/admin/dashboard", label: "儀表板", icon: LayoutDashboard },
  { href: "/admin/missions", label: "義診活動", icon: Stethoscope },
  { href: "/admin/volunteers", label: "志工清單", icon: Users, perm: "volunteers" },
  { href: "/admin/volunteers/qa", label: "問答管理", icon: MessageSquare },
  { href: "/admin/groups", label: "分組管理", icon: UsersRound },
  { href: "/admin/rooms", label: "住宿分配", icon: BedDouble },
  { href: "/admin/calendar", label: "行程表", icon: Calendar },
  { href: "/admin/inventory", label: "庫存表", icon: Package, perm: "inventory" },
  { href: "/admin/announcements", label: "通知發送", icon: Megaphone, perm: "announcements" },
  { href: "/admin/pickups", label: "機場接送", icon: Car },
  { href: "/admin/reports", label: "統計報表", icon: BarChart3 },
];

const linkBase = "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors";

export function AdminNav({ userName, isAdmin = true, permissions = [] }: { userName: string; isAdmin?: boolean; permissions?: string[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // 管理員看全部；授權志工只看獲授權的項目
  const visibleLinks = isAdmin ? links : links.filter(l => l.perm && permissions.includes(l.perm));
  // 目前頁面標題（手機頂列顯示），取最長相符的路徑
  const current = [...links].sort((a, b) => b.href.length - a.href.length)
    .find(l => pathname === l.href || pathname.startsWith(l.href + "/"));

  // 共用的選單內容（桌機側欄與手機抽屜共用）
  const navBody = (
    <>
      {!isAdmin && (
        <>
          <Link
            href="/volunteer/dashboard"
            onClick={() => setOpen(false)}
            className={cn(linkBase, "text-white/80 hover:bg-white/10 hover:text-white")}
          >
            <ArrowLeft className="w-4 h-4" />
            返回志工頁
          </Link>
          <div className="my-2" style={{ borderTop: '1px solid #A8894E' }} />
        </>
      )}
      {visibleLinks.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          className={cn(linkBase, pathname === href ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10 hover:text-white")}
        >
          <Icon className="w-4 h-4" />
          {label}
        </Link>
      ))}
    </>
  );

  const signOutBtn = (
    <button
      onClick={() => signOut({ callbackUrl: "/" })}
      className={cn(linkBase, "text-white/80 hover:bg-white/10 hover:text-white w-full")}
    >
      <LogOut className="w-4 h-4" />
      登出
    </button>
  );

  return (
    <>
      {/* 桌機側欄 */}
      <aside className="hidden md:flex w-44 flex-shrink-0 flex-col" style={{ backgroundColor: '#C0A163' }}>
        <div className="px-5 py-5" style={{ borderBottom: '1px solid #A8894E' }}>
          <div className="flex items-center gap-2">
            <img src="/dengo-outline.png" alt="Logo" className="h-6 w-auto" />
            <img src="/dengo-word-white.png" alt="Dengo3 Admin" className="h-4 w-auto" />
          </div>
          <p className="text-xs text-white/70 mt-2 truncate">{userName}</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">{navBody}</nav>
        <div className="px-3 py-4" style={{ borderTop: '1px solid #A8894E' }}>{signOutBtn}</div>
      </aside>

      {/* 手機頂列 */}
      <header className="md:hidden fixed top-0 inset-x-0 z-40 flex items-center gap-1 px-2 h-14" style={{ backgroundColor: '#C0A163' }}>
        <button onClick={() => setOpen(true)} className="p-2 text-white" aria-label="開啟選單">
          <Menu className="w-5 h-5" />
        </button>
        {!isAdmin && (
          <Link href="/volunteer/dashboard" className="flex items-center gap-1 text-white/90 text-sm font-medium px-1" aria-label="返回志工頁">
            <ArrowLeft className="w-4 h-4" />
            志工頁
          </Link>
        )}
        <span className="flex-1 text-center text-base font-semibold text-white truncate px-1">{current?.label ?? ""}</span>
        <button onClick={() => signOut({ callbackUrl: "/" })} className="p-2 text-white/90" aria-label="登出">
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* 手機抽屜選單 */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute top-0 left-0 bottom-0 w-64 flex flex-col" style={{ backgroundColor: '#C0A163' }}>
            <div className="px-5 py-5 flex items-center justify-between gap-2" style={{ borderBottom: '1px solid #A8894E' }}>
              <div className="flex items-center gap-2 min-w-0">
                <img src="/dengo-outline.png" alt="Logo" className="h-6 w-auto flex-shrink-0" />
                <p className="text-xs text-white/70 truncate">{userName}</p>
              </div>
              <button onClick={() => setOpen(false)} className="p-1 text-white" aria-label="關閉選單">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">{navBody}</nav>
            <div className="px-3 py-4" style={{ borderTop: '1px solid #A8894E' }}>{signOutBtn}</div>
          </aside>
        </div>
      )}
    </>
  );
}

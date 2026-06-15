"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { volunteerLinks } from "@/components/volunteer/nav";
import { LayoutDashboard, Users, BedDouble, Calendar, Package, Megaphone, Car, BarChart3, LogOut, UsersRound, MessageSquare, Stethoscope, Menu, X } from "lucide-react";

const links = [
  { href: "/admin/dashboard", label: "儀表板", icon: LayoutDashboard },
  { href: "/admin/missions", label: "義診活動", icon: Stethoscope },
  { href: "/admin/volunteers", label: "志工清單", icon: Users, perms: ["volunteers"] },
  { href: "/admin/volunteers/qa", label: "問答管理", icon: MessageSquare },
  { href: "/admin/groups", label: "分組管理", icon: UsersRound },
  { href: "/admin/rooms", label: "住宿分配", icon: BedDouble },
  { href: "/admin/calendar", label: "行程表", icon: Calendar },
  { href: "/admin/inventory", label: "庫存表", icon: Package, perms: ["inventory", "inventory_edit"] },
  { href: "/admin/announcements", label: "通知發送", icon: Megaphone, perms: ["announcements"] },
  { href: "/admin/pickups", label: "機場接送", icon: Car },
  { href: "/admin/reports", label: "統計報表", icon: BarChart3 },
];

const linkBase = "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors";

export function AdminNav({ userName, isAdmin = true, permissions = [] }: { userName: string; isAdmin?: boolean; permissions?: string[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // 管理員：完整後台選單；授權志工：完整志工選單 + 獲授權的後台項目
  const grantedAdmin = links.filter(l => l.perms && l.perms.some(p => permissions.includes(p)));

  const renderLink = ({ href, label, icon: Icon }: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      className={cn(linkBase, pathname === href ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10 hover:text-white")}
    >
      <Icon className="w-4 h-4" />
      {label}
    </Link>
  );

  // 共用的選單內容（桌機側欄與手機抽屜共用）
  const navBody = isAdmin ? (
    <>{links.map(renderLink)}</>
  ) : (
    <>
      {volunteerLinks.map(renderLink)}
      {grantedAdmin.length > 0 && <div className="my-2" style={{ borderTop: '1px solid #A8894E' }} />}
      {grantedAdmin.map(renderLink)}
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

      {/* 手機頂列：漢堡 + 圖形 logo + 登出 */}
      <header className="md:hidden fixed top-0 inset-x-0 z-40 flex items-center px-2 h-14" style={{ backgroundColor: '#C0A163' }}>
        <button onClick={() => setOpen(true)} className="p-2 text-white" aria-label="開啟選單">
          <Menu className="w-5 h-5" />
        </button>
        <Link href="/" className="flex-1 flex justify-center" aria-label="回首頁">
          <img src="/dengo-outline.png" alt="Dengo" className="h-7 w-auto" />
        </Link>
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

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, BedDouble, Calendar, Package, Megaphone, Car, BarChart3, LogOut, UsersRound, MessageSquare, Stethoscope } from "lucide-react";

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

export function AdminNav({ userName, isAdmin = true, permissions = [] }: { userName: string; isAdmin?: boolean; permissions?: string[] }) {
  const pathname = usePathname();
  // 管理員看全部；授權志工只看獲授權的項目
  const visibleLinks = isAdmin ? links : links.filter(l => l.perm && permissions.includes(l.perm));
  return (
    <aside className="w-44 flex-shrink-0 flex flex-col" style={{ backgroundColor: '#C0A163' }}>
      <div className="px-5 py-5" style={{ borderBottom: '1px solid #A8894E' }}>
        <div className="flex items-center gap-2">
          <img src="/dengo-outline.png" alt="Logo" className="h-6 w-auto" />
          <img src="/dengo-word-white.png" alt="Dengo3 Admin" className="h-4 w-auto" />
        </div>
        <p className="text-xs text-white/70 mt-2 truncate">{userName}</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {visibleLinks.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              pathname === href ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="px-3 py-4" style={{ borderTop: '1px solid #A8894E' }}>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white w-full transition-colors"
        >
          <LogOut className="w-4 h-4" />
          登出
        </button>
      </div>
    </aside>
  );
}

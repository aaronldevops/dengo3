"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, BedDouble, Calendar, Package, Megaphone, Car, BarChart3, LogOut, UsersRound, MessageSquare } from "lucide-react";

const links = [
  { href: "/admin/dashboard", label: "儀表板", icon: LayoutDashboard },
  { href: "/admin/volunteers", label: "志工管理", icon: Users },
  { href: "/admin/volunteers/qa", label: "問答管理", icon: MessageSquare },
  { href: "/admin/groups", label: "分組管理", icon: UsersRound },
  { href: "/admin/rooms", label: "住宿分配", icon: BedDouble },
  { href: "/admin/calendar", label: "行事曆", icon: Calendar },
  { href: "/admin/equipment", label: "器材設備", icon: Package },
  { href: "/admin/announcements", label: "公告事項", icon: Megaphone },
  { href: "/admin/pickups", label: "機場接送", icon: Car },
  { href: "/admin/reports", label: "統計報表", icon: BarChart3 },
];

export function AdminNav({ userName }: { userName: string }) {
  const pathname = usePathname();
  return (
    <aside className="w-56 flex-shrink-0 bg-gray-900 flex flex-col">
      <div className="px-5 py-5 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">志</div>
          <span className="text-sm font-semibold text-white">後台管理</span>
        </div>
        <p className="text-xs text-gray-400 mt-2 truncate">{userName}</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              pathname === href ? "bg-blue-600 text-white" : "text-gray-300 hover:bg-gray-800 hover:text-white"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="px-3 py-4 border-t border-gray-700">
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white w-full transition-colors"
        >
          <LogOut className="w-4 h-4" />
          登出
        </button>
      </div>
    </aside>
  );
}

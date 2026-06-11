"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { LayoutDashboard, User, Users, Calendar, MessageCircle, LogOut } from "lucide-react";

const links = [
  { href: "/volunteer/dashboard", label: "首頁", icon: LayoutDashboard },
  { href: "/volunteer/profile", label: "個人資料", icon: User },
  { href: "/volunteer/groups", label: "分組名單", icon: Users },
  { href: "/volunteer/schedule", label: "日程表", icon: Calendar },
  { href: "/volunteer/qa", label: "提問", icon: MessageCircle },
];

export function VolunteerNav({ userName }: { userName: string }) {
  const pathname = usePathname();
  return (
    <aside className="w-56 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col">
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">志</div>
          <span className="text-sm font-semibold text-gray-900">志工入口</span>
        </div>
        <p className="text-xs text-gray-500 mt-2 truncate">{userName}</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              pathname === href ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="px-3 py-4 border-t border-gray-100">
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 w-full transition-colors"
        >
          <LogOut className="w-4 h-4" />
          登出
        </button>
      </div>
    </aside>
  );
}

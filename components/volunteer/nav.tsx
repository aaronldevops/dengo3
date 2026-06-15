"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { LayoutDashboard, User, Users, Calendar, MessageCircle, LogOut, Plane, BedDouble, Package, Megaphone } from "lucide-react";

export const volunteerLinks = [
  { href: "/volunteer/dashboard", label: "重要訊息", short: "訊息", icon: LayoutDashboard },
  { href: "/volunteer/profile", label: "個人資料", short: "帳號", icon: User },
  { href: "/volunteer/registrations", label: "報名和航班", short: "航班", icon: Plane },
  { href: "/volunteer/groups", label: "分組名單", short: "分組", icon: Users },
  { href: "/volunteer/rooms", label: "住宿分配", short: "住宿", icon: BedDouble },
  { href: "/volunteer/schedule", label: "日程表", short: "日程", icon: Calendar },
  { href: "/volunteer/qa", label: "問題與建議", short: "問答", icon: MessageCircle },
];
const links = volunteerLinks;

// 授權後出現的後台功能（任一權限即顯示；編輯權限含檢視）
const adminLinks = [
  { href: "/admin/inventory", label: "庫存表", short: "庫存", icon: Package, perms: ["inventory", "inventory_edit"] },
  { href: "/admin/announcements", label: "通知發送", short: "通知", icon: Megaphone, perms: ["announcements"] },
  { href: "/admin/volunteers", label: "志工清單", short: "志工", icon: Users, perms: ["volunteers"] },
];

export function VolunteerNav({ userName, permissions = [] }: { userName: string; permissions?: string[] }) {
  const pathname = usePathname();
  const granted = adminLinks.filter(l => l.perms.some(p => permissions.includes(p)));

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 flex-shrink-0 flex-col" style={{ backgroundColor: '#C0A163' }}>
        <div className="px-5 py-5" style={{ borderBottom: '1px solid #A8894E' }}>
          <div className="flex items-center gap-2">
            <img src="/dengo-gold.png" alt="Logo" className="h-6 w-auto" style={{ filter: 'brightness(0) invert(1)' }} />
            <img src="/dengo-word-white.png" alt="Dengo volunteers" className="h-4 w-auto" />
          </div>
          <p className="text-2xl font-semibold text-white mt-2 truncate">{userName}</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {links.map(({ href, label, icon: Icon }) => (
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
          {granted.length > 0 && <div className="my-2" style={{ borderTop: '1px solid #A8894E' }} />}
          {granted.map(({ href, label, icon: Icon }) => (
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

      {/* Mobile top bar */}
      <header
        className="md:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between px-4 h-14"
        style={{ backgroundColor: '#C0A163' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <img src="/dengo-gold.png" alt="Logo" className="h-7 w-auto flex-shrink-0" style={{ filter: 'brightness(0) invert(1)' }} />
          <span className="text-base font-semibold text-white truncate">{userName}</span>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-1.5 text-white/90 text-sm p-2 -mr-2 hover:text-white"
        >
          <LogOut className="w-4 h-4" />
          登出
        </button>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 flex"
        style={{ backgroundColor: '#C0A163', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {[...links, ...granted].map(({ href, short, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors",
                active ? "text-white" : "text-white/70"
              )}
              style={active ? { backgroundColor: 'rgba(255,255,255,0.15)' } : undefined}
            >
              <Icon className="w-5 h-5" />
              {short}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

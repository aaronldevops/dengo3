import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt } from "@/lib/utils";
import Link from "next/link";

export default async function VolunteerDashboard() {
  const session = await auth();
  const userId = session!.user.id;

  const [user, announcements, events, myGroups] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: { passportInfo: true, flights: true },
    }),
    prisma.announcement.findMany({ where: { isPublic: true }, orderBy: { publishedAt: "desc" }, take: 3, include: { author: { select: { name: true } } } }),
    prisma.event.findMany({ where: { isPublic: true, endAt: { gte: new Date() } }, orderBy: { startAt: "asc" }, take: 5 }),
    prisma.groupMember.findMany({ where: { userId }, include: { group: { include: { leader: { select: { name: true } }, members: { include: { user: { select: { name: true } } } } } } } }),
  ]);

  const statusMap: Record<string, { label: string; variant: "warning" | "success" | "danger" }> = {
    PENDING: { label: "待審核", variant: "warning" },
    APPROVED: { label: "已核准", variant: "success" },
    REJECTED: { label: "未核准", variant: "danger" },
  };
  const st = statusMap[user?.status ?? "PENDING"];

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">歡迎回來，{user?.name}</h1>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-sm text-gray-500">帳號狀態：</span>
          <Badge variant={st.variant}>{st.label}</Badge>
        </div>
        {user?.status === "PENDING" && (
          <p className="text-sm text-amber-600 bg-amber-50 rounded-lg px-4 py-2 mt-3">
            您的報名正在審核中，請確認護照與航班資料已完整填寫。
          </p>
        )}
      </div>

      {/* Info completeness */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className={`rounded-xl p-4 border ${user?.passportInfo ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
          <p className="text-xs font-medium text-gray-500 mb-1">護照資料</p>
          <p className={`text-sm font-semibold ${user?.passportInfo ? "text-green-700" : "text-amber-700"}`}>
            {user?.passportInfo ? "已填寫" : "尚未填寫"}
          </p>
          {!user?.passportInfo && <Link href="/volunteer/profile" className="text-xs text-blue-600 hover:underline">立即填寫</Link>}
        </div>
        <div className={`rounded-xl p-4 border ${(user?.flights?.length ?? 0) > 0 ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
          <p className="text-xs font-medium text-gray-500 mb-1">航班資料</p>
          <p className={`text-sm font-semibold ${(user?.flights?.length ?? 0) > 0 ? "text-green-700" : "text-amber-700"}`}>
            {(user?.flights?.length ?? 0) > 0 ? `${user?.flights?.length} 筆` : "尚未填寫"}
          </p>
          {(user?.flights?.length ?? 0) === 0 && <Link href="/volunteer/profile" className="text-xs text-blue-600 hover:underline">立即填寫</Link>}
        </div>
        <div className={`rounded-xl p-4 border ${myGroups.length > 0 ? "border-green-200 bg-green-50" : "border-gray-200 bg-gray-50"}`}>
          <p className="text-xs font-medium text-gray-500 mb-1">分組狀態</p>
          <p className={`text-sm font-semibold ${myGroups.length > 0 ? "text-green-700" : "text-gray-500"}`}>
            {myGroups.length > 0 ? myGroups.map(m => m.group.name).join(", ") : "尚未分組"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Announcements */}
        <Card>
          <CardHeader><CardTitle>最新公告</CardTitle></CardHeader>
          <CardContent>
            {announcements.length === 0 ? <p className="text-sm text-gray-400">暫無公告</p> : (
              <ul className="space-y-3">
                {announcements.map(a => (
                  <li key={a.id} className="pb-3 border-b border-gray-50 last:border-0 last:pb-0">
                    <p className="text-sm font-medium text-gray-800">{a.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{a.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Upcoming events */}
        <Card>
          <CardHeader><CardTitle>近期活動</CardTitle></CardHeader>
          <CardContent>
            {events.length === 0 ? <p className="text-sm text-gray-400">暫無活動</p> : (
              <ul className="space-y-3">
                {events.map(e => (
                  <li key={e.id} className="pb-3 border-b border-gray-50 last:border-0 last:pb-0">
                    <p className="text-sm font-medium text-gray-800">{e.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{fmt(e.startAt)} {e.location && `· ${e.location}`}</p>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/volunteer/schedule" className="text-xs text-blue-600 hover:underline mt-3 block">查看完整日程 →</Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

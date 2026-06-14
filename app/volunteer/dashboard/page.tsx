import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt } from "@/lib/utils";
import Link from "next/link";
import { AnnouncementsCard } from "@/components/volunteer/announcement-list";
import { NewNotificationsCard } from "@/components/volunteer/new-notifications-card";

export default async function VolunteerDashboard() {
  const session = await auth();
  const userId = session!.user.id;

  const [user, announcements, events, myGroups, myRegs] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: { passportInfo: true, flights: true },
    }),
    prisma.announcement.findMany({ where: { OR: [{ audience: "ALL", isPublic: true, mission: { isActive: true } }, { audience: "INDIVIDUAL", recipientIds: { has: userId } }] }, orderBy: { publishedAt: "desc" }, take: 20, include: { author: { select: { name: true } }, mission: { select: { id: true, name: true } } } }),
    prisma.event.findMany({ where: { isPublic: true, endAt: { gte: new Date() } }, orderBy: { startAt: "asc" }, take: 5 }),
    prisma.groupMember.findMany({ where: { userId }, include: { group: { include: { leader: { select: { name: true } }, members: { include: { user: { select: { name: true } } } }, mission: { select: { name: true, startDate: true, endDate: true } } } } } }),
    prisma.missionRegistration.findMany({ where: { userId }, include: { mission: { select: { name: true, startDate: true, endDate: true } } } }),
  ]);

  const period = (m: { startDate: Date; endDate: Date }) =>
    `${m.startDate.toLocaleDateString("zh-TW")} ～ ${m.endDate.toLocaleDateString("zh-TW")}`;

  const statusMap: Record<string, { label: string; variant: "pink" | "muted" | "warning" | "success" | "danger" }> = {
    UNCONFIRMED: { label: "待確認", variant: "pink" },
    PENDING: { label: "尚未提供航班資訊", variant: "warning" },
    APPROVED: { label: "確認出發", variant: "success" },
    CANCELLED: { label: "取消報名", variant: "muted" },
    REJECTED: { label: "取消報名", variant: "muted" },
  };
  const st = statusMap[user?.status ?? "UNCONFIRMED"];

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto">
      {/* 重要通知 + 近期活動（移到最上方，通知略寬） */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">
        {/* Announcements（佔 3/5） */}
        <div className="lg:col-span-3">
          <AnnouncementsCard announcements={announcements.map(a => ({ id: a.id, title: a.title, content: a.content, imageUrls: a.imageUrls, imageCaptions: a.imageCaptions, publishedAt: a.publishedAt.toISOString(), audience: a.audience, mission: a.mission }))} />
        </div>

        {/* Upcoming events（佔 2/5） */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>近期活動</CardTitle></CardHeader>
          <CardContent>
            {events.length === 0 ? <p className="text-sm text-gray-400">暫無活動</p> : (
              <ul className="space-y-3">
                {events.map(e => (
                  <li key={e.id} className="pb-3 border-b border-gray-50 last:border-0 last:pb-0">
                    <Link href={`/volunteer/schedule?date=${e.startAt.toISOString().slice(0, 10)}&event=${e.id}`} className="block group">
                      <p className="text-[17px] font-medium text-gray-800 group-hover:text-brand transition-colors">{e.title}</p>
                      <p className="text-base text-gray-500 mt-0.5">{fmt(e.startAt)} {e.location && `· ${e.location}`}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/volunteer/schedule" className="text-xs text-brand hover:underline mt-3 block">查看完整日程 →</Link>
          </CardContent>
        </Card>
      </div>

      <div className="mb-8">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">帳號狀態：</span>
          <Badge variant={st.variant}>{st.label}</Badge>
        </div>
        {user?.status === "UNCONFIRMED" && (
          <p className="text-sm text-gray-600 bg-gray-100 rounded-lg px-4 py-2 mt-3">
            您的報名已送出，等待主辦單位確認中。
          </p>
        )}
        {user?.status === "PENDING" && (
          <p className="text-sm text-amber-600 bg-amber-50 rounded-lg px-4 py-2 mt-3">
            報名已確認！請至「報名和航班」填寫您的航班資訊，完成後即可確認出發。
          </p>
        )}
      </div>

      {/* Info completeness */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <NewNotificationsCard notifications={announcements.map(a => ({ id: a.id, title: a.title, content: a.content, audience: a.audience, publishedAt: a.publishedAt.toISOString(), mission: a.mission }))} />
        <div className={`rounded-xl p-4 border ${user?.passportInfo ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
          <p className="text-xs font-medium text-gray-500 mb-1">護照資料</p>
          <p className={`text-sm font-semibold ${user?.passportInfo ? "text-green-700" : "text-amber-700"}`}>
            {user?.passportInfo ? "已填寫" : "尚未填寫"}
          </p>
          {!user?.passportInfo && <Link href="/volunteer/profile" className="text-xs text-brand hover:underline">立即填寫</Link>}
        </div>
        <div className={`rounded-xl p-4 border ${(user?.flights?.length ?? 0) > 0 ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
          <p className="text-xs font-medium text-gray-500 mb-1">航班資料</p>
          <p className={`text-sm font-semibold ${(user?.flights?.length ?? 0) > 0 ? "text-green-700" : "text-amber-700"}`}>
            {(user?.flights?.length ?? 0) > 0 ? `${user?.flights?.length} 筆` : "尚未填寫"}
          </p>
          {myRegs.map(r => (
            <p key={r.id} className="text-xs text-gray-500 mt-1">{r.mission.name}・{period(r.mission)}</p>
          ))}
          {(user?.flights?.length ?? 0) === 0 && <Link href="/volunteer/profile" className="text-xs text-brand hover:underline">立即填寫</Link>}
        </div>
        <div className={`rounded-xl p-4 border ${myGroups.length > 0 ? "border-green-200 bg-green-50" : "border-gray-200 bg-gray-50"}`}>
          <p className="text-xs font-medium text-gray-500 mb-1">分組狀態</p>
          <p className={`text-sm font-semibold ${myGroups.length > 0 ? "text-green-700" : "text-gray-500"}`}>
            {myGroups.length > 0 ? myGroups.map(m => m.group.name).join(", ") : "尚未分組"}
          </p>
          {myGroups.map(m => m.group.mission && (
            <p key={m.id} className="text-xs text-gray-500 mt-1">{m.group.mission.name}・{period(m.group.mission)}</p>
          ))}
          {myGroups.length === 0 && myRegs.map(r => (
            <p key={r.id} className="text-xs text-gray-500 mt-1">{r.mission.name}・{period(r.mission)}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

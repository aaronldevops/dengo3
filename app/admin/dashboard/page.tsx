import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BedDouble, Package, MessageCircle } from "lucide-react";
import Link from "next/link";

export default async function AdminDashboard() {
  const [totalVolunteers, pending, approved, rooms, equipment, questions] = await Promise.all([
    prisma.user.count({ where: { role: "VOLUNTEER" } }),
    prisma.user.count({ where: { role: "VOLUNTEER", status: "PENDING" } }),
    prisma.user.count({ where: { role: "VOLUNTEER", status: "APPROVED" } }),
    prisma.room.count(),
    prisma.inventoryItem.count(),
    prisma.qA.count({ where: { answer: null } }),
  ]);

  const recentVolunteers = await prisma.user.findMany({
    where: { role: "VOLUNTEER" },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { passportInfo: true },
  });

  const stats = [
    { label: "志工總數", value: totalVolunteers, sub: `${approved} 確認出發`, icon: Users, color: "text-brand", bg: "bg-brand-light", href: "/admin/volunteers" },
    { label: "尚未提供航班資訊", value: pending, sub: "需要處理", icon: Users, color: "text-amber-600", bg: "bg-amber-50", href: "/admin/volunteers?status=PENDING" },
    { label: "住宿房間", value: rooms, sub: "間", icon: BedDouble, color: "text-green-600", bg: "bg-green-50", href: "/admin/rooms" },
    { label: "庫存品項", value: equipment, sub: "項", icon: Package, color: "text-purple-600", bg: "bg-purple-50", href: "/admin/inventory" },
    { label: "待回覆問題", value: questions, sub: "則", icon: MessageCircle, color: "text-red-600", bg: "bg-red-50", href: "/admin/volunteers" },
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-8">Dentist can go anywhere</h1>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {stats.map(s => (
          <Link key={s.label} href={s.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="pt-5 pb-4">
                <div className={`w-9 h-9 ${s.bg} rounded-lg flex items-center justify-center mb-3`}>
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs font-medium text-gray-500 mt-0.5">{s.label}</p>
                <p className="text-xs text-gray-400">{s.sub}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>最新報名志工</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 font-medium text-gray-500">姓名</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">電子郵件</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">國籍</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">狀態</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">報名時間</th>
                </tr>
              </thead>
              <tbody>
                {recentVolunteers.map(v => (
                  <tr key={v.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2.5 px-3 font-medium text-gray-900">{v.name}</td>
                    <td className="py-2.5 px-3 text-gray-500">{v.email}</td>
                    <td className="py-2.5 px-3 text-gray-500">{v.passportInfo?.nationality || "—"}</td>
                    <td className="py-2.5 px-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        v.status === "APPROVED" ? "bg-green-100 text-green-700" :
                        v.status === "CANCELLED" || v.status === "REJECTED" ? "bg-gray-100 text-gray-400" :
                        v.status === "UNCONFIRMED" ? "bg-pink-100 text-pink-600" : "bg-amber-100 text-amber-700"
                      }`}>
                        {v.status === "APPROVED" ? "確認出發" : v.status === "CANCELLED" || v.status === "REJECTED" ? "取消報名" : v.status === "UNCONFIRMED" ? "待確認" : "尚未提供航班資訊"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-gray-400">{new Date(v.createdAt).toLocaleDateString("zh-TW")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link href="/admin/volunteers" className="text-sm text-brand hover:underline mt-4 block">查看所有志工 →</Link>
        </CardContent>
      </Card>
    </div>
  );
}

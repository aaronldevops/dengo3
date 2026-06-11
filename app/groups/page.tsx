import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";
import Link from "next/link";

export default async function PublicGroupsPage() {
  const groups = await prisma.group.findMany({
    include: {
      leader: { select: { name: true } },
      members: { include: { user: { select: { name: true } } } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">志</div>
            <span className="text-lg font-semibold text-gray-900">志工管理系統</span>
          </Link>
          <Link href="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">登入</Link>
        </div>
      </header>
      <div className="max-w-6xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">分組名單</h1>
        {groups.length === 0 ? (
          <p className="text-center text-gray-400 py-20">分組尚未公布</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map(g => (
              <Card key={g.id}>
                <CardHeader>
                  <CardTitle>{g.name}</CardTitle>
                  {g.description && <p className="text-sm text-gray-500 mt-1">{g.description}</p>}
                  {g.leader && <p className="text-xs text-gray-400 mt-1">組長：{g.leader.name}</p>}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-2">
                    <Users className="w-3.5 h-3.5" />
                    <span>{g.members.length} 位成員</span>
                  </div>
                  <ul className="grid grid-cols-2 gap-1">
                    {g.members.map(m => (
                      <li key={m.id} className="text-sm bg-gray-50 rounded-lg px-2.5 py-1.5 text-gray-700">{m.user.name}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

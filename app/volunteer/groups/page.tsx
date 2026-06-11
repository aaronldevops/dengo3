import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";

export default async function VolunteerGroupsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const groups = await prisma.group.findMany({
    include: {
      leader: { select: { name: true } },
      members: { include: { user: { select: { id: true, name: true } } } },
    },
    orderBy: { name: "asc" },
  });

  const myGroupIds = groups.filter(g => g.members.some(m => m.userId === userId)).map(g => g.id);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">分組名單</h1>
      {groups.length === 0 ? (
        <div className="text-center py-16 text-gray-400">尚未建立分組</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {groups.map(g => (
            <Card key={g.id} className={myGroupIds.includes(g.id) ? "border-blue-200 ring-1 ring-blue-200" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{g.name}</CardTitle>
                  {myGroupIds.includes(g.id) && <Badge variant="info">我的分組</Badge>}
                </div>
                {g.description && <p className="text-sm text-gray-500 mt-1">{g.description}</p>}
                {g.leader && <p className="text-xs text-gray-400 mt-1">組長：{g.leader.name}</p>}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                  <Users className="w-3.5 h-3.5" />
                  <span>{g.members.length} 位成員</span>
                </div>
                <ul className="grid grid-cols-2 gap-1.5">
                  {g.members.map(m => (
                    <li
                      key={m.id}
                      className={`text-sm rounded-lg px-2.5 py-1.5 ${m.userId === userId ? "bg-blue-50 text-blue-700 font-medium" : "bg-gray-50 text-gray-700"}`}
                    >
                      {m.user.name}
                      {m.role !== "Member" && <span className="text-xs text-gray-400 ml-1">({m.role})</span>}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

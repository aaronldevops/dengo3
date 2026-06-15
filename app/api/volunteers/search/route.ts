import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAccess } from "@/lib/access";

export async function GET(req: Request) {
  const a = await getAccess();
  // 志工清單或通知發送權限者皆可搜尋志工（通知需要選接收人）
  if (!a.isAdmin && !a.permissions.includes("volunteers") && !a.permissions.includes("announcements")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json([]);

  const ci = { contains: q, mode: "insensitive" as const };
  const users = await prisma.user.findMany({
    where: {
      role: "VOLUNTEER",
      OR: [
        { name: ci },
        { englishNickname: ci },
        { passportName: ci },
        { missionRegistrations: { some: { profession: ci } } },
      ],
    },
    select: {
      id: true,
      name: true,
      englishNickname: true,
      missionRegistrations: { select: { profession: true } },
    },
    take: 10,
    orderBy: { name: "asc" },
  });

  return NextResponse.json(
    users.map(u => ({
      id: u.id,
      name: u.name,
      englishNickname: u.englishNickname,
      profession: [...new Set(u.missionRegistrations.map(r => r.profession).filter(Boolean))].join("、"),
    }))
  );
}

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "COORDINATOR"].includes(session.user.role as string)) {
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

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const missions = await prisma.medicalMission.findMany({
    orderBy: { startDate: "asc" },
    include: { _count: { select: { registrations: true, groups: true } } },
  });
  return NextResponse.json(missions);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "COORDINATOR"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const { name, countries, startDate, endDate, description, imageUrls, organizer, coOrganizer } = body;
  if (!name || !countries?.length || !startDate || !endDate || !organizer) {
    return NextResponse.json({ error: "缺少必填欄位" }, { status: 400 });
  }
  const mission = await prisma.medicalMission.create({
    data: { name, countries, startDate: new Date(startDate), endDate: new Date(endDate), description, imageUrls: imageUrls ?? [], organizer, coOrganizer },
  });
  return NextResponse.json(mission, { status: 201 });
}

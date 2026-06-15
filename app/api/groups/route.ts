import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAccess } from "@/lib/access";

// 管理員或具「分組管理」權限的志工皆可變更分組
async function requireAdmin() {
  return (await requireAccess("groups")) ? true : null;
}

export async function GET() {
  const groups = await prisma.group.findMany({
    include: {
      leader: {
        select: {
          id: true, name: true, englishNickname: true,
          missionRegistrations: { select: { missionId: true, profession: true } },
        },
      },
      mission: { select: { id: true, name: true } },
      members: {
        include: {
          user: {
            select: {
              id: true, name: true, email: true, englishNickname: true,
              missionRegistrations: { select: { missionId: true, profession: true } },
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(groups);
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name, description, leaderId, missionId, startDate, endDate } = await req.json();
  if (!missionId) return NextResponse.json({ error: "請選擇活動" }, { status: 400 });
  const group = await prisma.group.create({
    data: {
      name,
      description,
      leaderId,
      missionId,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
  });
  return NextResponse.json(group, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, ...data } = await req.json();
  const group = await prisma.group.update({ where: { id }, data });
  return NextResponse.json(group);
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await prisma.group.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

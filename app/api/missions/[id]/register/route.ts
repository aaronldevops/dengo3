import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id: missionId } = await params;
  const userId = session.user.id;
  const existing = await prisma.missionRegistration.findUnique({
    where: { userId_missionId: { userId, missionId } },
  });
  if (existing) return NextResponse.json({ error: "已加入此活動" }, { status: 409 });
  const reg = await prisma.missionRegistration.create({ data: { userId, missionId } });
  return NextResponse.json(reg, { status: 201 });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id: missionId } = await params;
  const userId = session.user.id;
  await prisma.missionRegistration.delete({
    where: { userId_missionId: { userId, missionId } },
  });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return null;
  if (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR") return null;
  return session;
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { userId, roomId, checkIn, checkOut } = await req.json();

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { assignments: true },
  });
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  if (room.assignments.length >= room.capacity) {
    return NextResponse.json({ error: "Room is at full capacity" }, { status: 409 });
  }

  const existing = await prisma.roomAssignment.findFirst({
    where: { userId, roomId },
  });
  if (existing) return NextResponse.json({ error: "Already assigned to this room" }, { status: 409 });

  const assignment = await prisma.roomAssignment.create({
    data: { userId, roomId, checkIn: new Date(checkIn), checkOut: new Date(checkOut) },
  });
  return NextResponse.json(assignment, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, checkIn, checkOut } = await req.json();
  if (!id || !checkIn || !checkOut) {
    return NextResponse.json({ error: "缺少必要資料" }, { status: 400 });
  }
  const assignment = await prisma.roomAssignment.update({
    where: { id },
    data: { checkIn: new Date(checkIn), checkOut: new Date(checkOut) },
  });
  return NextResponse.json(assignment);
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await prisma.roomAssignment.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

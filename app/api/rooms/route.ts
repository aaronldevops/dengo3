import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return null;
  if (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR") return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rooms = await prisma.room.findMany({
    include: {
      hotel: { select: { id: true, name: true, missionId: true } },
      assignments: {
        include: { user: { select: { id: true, name: true, email: true, passportName: true } } },
      },
    },
    orderBy: { roomNumber: "asc" },
  });
  return NextResponse.json(rooms);
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const room = await prisma.room.create({
    data: {
      roomNumber: body.roomNumber || null,
      hotelId: body.hotelId || null,
      capacity: body.capacity ?? 2,
      type: body.type || "One double bed",
      checkIn: body.checkIn ? new Date(body.checkIn) : null,
      checkOut: body.checkOut ? new Date(body.checkOut) : null,
      notes: body.notes || null,
      missionId: body.missionId || null,
    },
  });
  return NextResponse.json(room, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await prisma.room.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

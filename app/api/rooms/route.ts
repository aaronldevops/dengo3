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
      assignments: {
        include: { user: { select: { id: true, name: true, email: true } } },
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
  const room = await prisma.room.create({ data: body });
  return NextResponse.json(room, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await prisma.room.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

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

  const hotels = await prisma.hotel.findMany({
    include: { mission: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(hotels);
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name, address, missionId, checkIn, checkOut } = await req.json();
  if (!name) return NextResponse.json({ error: "請填寫飯店名稱" }, { status: 400 });

  const hotel = await prisma.hotel.create({
    data: {
      name,
      address: address || null,
      missionId: missionId || null,
      checkIn: checkIn ? new Date(checkIn) : null,
      checkOut: checkOut ? new Date(checkOut) : null,
    },
  });
  return NextResponse.json(hotel, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, name, address, missionId, checkIn, checkOut } = await req.json();
  if (!id) return NextResponse.json({ error: "缺少飯店 ID" }, { status: 400 });
  if (!name) return NextResponse.json({ error: "請填寫飯店名稱" }, { status: 400 });

  const hotel = await prisma.hotel.update({
    where: { id },
    data: {
      name,
      address: address || null,
      missionId: missionId || null,
      checkIn: checkIn ? new Date(checkIn) : null,
      checkOut: checkOut ? new Date(checkOut) : null,
    },
  });
  return NextResponse.json(hotel);
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await prisma.hotel.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

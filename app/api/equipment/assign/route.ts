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

  const { userId, equipmentId, notes } = await req.json();

  const item = await prisma.equipment.findUnique({ where: { id: equipmentId } });
  if (!item) return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
  if (item.availableQty < 1) return NextResponse.json({ error: "No units available" }, { status: 409 });

  const [assign] = await prisma.$transaction([
    prisma.equipmentAssign.create({ data: { userId, equipmentId, notes } }),
    prisma.equipment.update({
      where: { id: equipmentId },
      data: { availableQty: { decrement: 1 } },
    }),
  ]);

  return NextResponse.json(assign, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, condition } = await req.json();

  const assign = await prisma.equipmentAssign.findUnique({ where: { id } });
  if (!assign) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

  const [updated] = await prisma.$transaction([
    prisma.equipmentAssign.update({
      where: { id },
      data: { returnedAt: new Date(), condition },
    }),
    prisma.equipment.update({
      where: { id: assign.equipmentId },
      data: { availableQty: { increment: 1 } },
    }),
  ]);

  return NextResponse.json(updated);
}

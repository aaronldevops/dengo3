import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mission = await prisma.medicalMission.findUnique({
    where: { id },
    include: {
      groups: { include: { members: { include: { user: { select: { id: true, name: true } } } } } },
      rooms: { include: { assignments: { include: { user: { select: { id: true, name: true } } } } } },
      _count: { select: { registrations: true } },
    },
  });
  if (!mission) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(mission);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "COORDINATOR"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json();
  const mission = await prisma.medicalMission.update({
    where: { id },
    data: {
      ...(body.name && { name: body.name }),
      ...(body.countries?.length && { countries: body.countries }),
      ...(body.startDate && { startDate: new Date(body.startDate) }),
      ...(body.endDate && { endDate: new Date(body.endDate) }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.imageUrls !== undefined && { imageUrls: body.imageUrls }),
      ...(body.organizer && { organizer: body.organizer }),
      ...(body.coOrganizer !== undefined && { coOrganizer: body.coOrganizer }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
    },
  });
  return NextResponse.json(mission);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await params;
  await prisma.medicalMission.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

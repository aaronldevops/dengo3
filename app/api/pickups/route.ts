import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return null;
  if (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR") return null;
  return session;
}

export async function GET(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const missionId = searchParams.get("missionId");

  const pickups = await prisma.airportPickup.findMany({
    where: missionId ? { user: { missionRegistrations: { some: { missionId } } } } : {},
    include: {
      user: { select: { id: true, name: true, phone: true, email: true } },
      flightInfo: true,
    },
    orderBy: { flightInfo: { scheduledAt: "asc" } },
  });
  return NextResponse.json(pickups);
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { flightInfoId, userId, pickupTime, driverName, vehicle, notes } = await req.json();

  const flight = await prisma.flightInfo.findUnique({ where: { id: flightInfoId } });
  if (!flight) return NextResponse.json({ error: "Flight not found" }, { status: 404 });

  const pickup = await prisma.airportPickup.upsert({
    where: { flightInfoId },
    create: {
      flightInfoId,
      userId: userId || flight.userId,
      pickupTime: pickupTime ? new Date(pickupTime) : null,
      driverName,
      vehicle,
      notes,
    },
    update: {
      pickupTime: pickupTime ? new Date(pickupTime) : null,
      driverName,
      vehicle,
      notes,
    },
    include: {
      user: { select: { name: true, phone: true } },
      flightInfo: true,
    },
  });
  return NextResponse.json(pickup, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, status, driverName, vehicle, pickupTime, notes } = await req.json();
  const pickup = await prisma.airportPickup.update({
    where: { id },
    data: {
      status,
      driverName,
      vehicle,
      notes,
      pickupTime: pickupTime ? new Date(pickupTime) : undefined,
    },
  });
  return NextResponse.json(pickup);
}

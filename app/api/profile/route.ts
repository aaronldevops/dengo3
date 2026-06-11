import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { passportInfo: true, flights: true },
  });
  return NextResponse.json(user);
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, phone, passport, flights } = body;

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: { name, phone },
  });

  if (passport) {
    await prisma.passportInfo.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        number: passport.number,
        nationality: passport.nationality,
        expiryDate: new Date(passport.expiryDate),
        documentUrl: passport.documentUrl,
      },
      update: {
        number: passport.number,
        nationality: passport.nationality,
        expiryDate: new Date(passport.expiryDate),
        documentUrl: passport.documentUrl,
      },
    });
  }

  if (flights && Array.isArray(flights)) {
    await prisma.airportPickup.deleteMany({ where: { userId: session.user.id } });
    await prisma.flightInfo.deleteMany({ where: { userId: session.user.id } });
    if (flights.length > 0) {
      for (const f of flights as { flightNumber: string; airline: string; direction: string; scheduledAt: string; airport: string; needsPickup: boolean; notes?: string }[]) {
        const created = await prisma.flightInfo.create({
          data: {
            userId: session.user.id!,
            flightNumber: f.flightNumber,
            airline: f.airline,
            direction: f.direction as "INBOUND" | "OUTBOUND",
            scheduledAt: new Date(f.scheduledAt),
            airport: f.airport,
            needsPickup: f.needsPickup,
            notes: f.notes,
          },
        });
        if (f.needsPickup) {
          await prisma.airportPickup.create({
            data: { userId: session.user.id!, flightInfoId: created.id },
          });
        }
      }
    }
  }

  return NextResponse.json(user);
}

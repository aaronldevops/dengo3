import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const uid = session.user.id;

  const myAssignments = await prisma.roomAssignment.findMany({
    where: { userId: uid },
    include: {
      room: {
        include: {
          hotel: { select: { name: true, address: true } },
          assignments: { include: { user: { select: { id: true, name: true, englishNickname: true, passportName: true } } } },
        },
      },
    },
    orderBy: { checkIn: "asc" },
  });

  const result = myAssignments.map(a => ({
    id: a.id,
    checkIn: a.checkIn?.toISOString() ?? null,
    checkOut: a.checkOut?.toISOString() ?? null,
    room: {
      roomNumber: a.room.roomNumber,
      type: a.room.type,
      hotelName: a.room.hotel?.name ?? null,
      hotelAddress: a.room.hotel?.address ?? null,
    },
    roommates: a.room.assignments
      .filter(x => x.user.id !== uid)
      .map(x => ({
        name: x.user.englishNickname ? `${x.user.englishNickname}（${x.user.name}）` : x.user.name,
        passportName: x.user.passportName,
      })),
  }));

  return NextResponse.json(result);
}

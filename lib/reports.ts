import { prisma } from "@/lib/db";

// 依活動篩選：志工須在該活動有報名記錄
function userMissionFilter(missionId?: string) {
  return missionId ? { missionRegistrations: { some: { missionId } } } : {};
}

export async function getVolunteerStats(missionId?: string) {
  const base = { role: "VOLUNTEER" as const, ...userMissionFilter(missionId) };
  const [total, approved, pending, rejected] = await Promise.all([
    prisma.user.count({ where: base }),
    prisma.user.count({ where: { ...base, status: "APPROVED" } }),
    prisma.user.count({ where: { ...base, status: "PENDING" } }),
    prisma.user.count({ where: { ...base, status: { in: ["CANCELLED", "REJECTED"] } } }),
  ]);

  const passports = await prisma.passportInfo.groupBy({
    by: ["nationality"],
    where: missionId ? { user: userMissionFilter(missionId) } : {},
    _count: true,
    orderBy: { _count: { nationality: "desc" } },
  });

  return {
    total,
    approved,
    pending,
    rejected,
    byNationality: passports.map((p) => ({ nationality: p.nationality ?? "未填", count: p._count })),
  };
}

export async function getRoomOccupancy(missionId?: string) {
  const rooms = await prisma.room.findMany({
    where: missionId ? { hotel: { missionId } } : {},
    include: {
      hotel: { select: { name: true } },
      assignments: { include: { user: { select: { name: true, email: true } } } },
    },
    orderBy: { roomNumber: "asc" },
  });
  return rooms.map((r) => ({
    roomNumber: r.roomNumber ?? "--",
    building: r.hotel?.name ?? null,
    capacity: r.capacity,
    occupied: r.assignments.length,
    type: r.type,
    occupants: r.assignments.map((a) => ({ name: a.user.name, email: a.user.email, checkIn: a.checkIn, checkOut: a.checkOut })),
  }));
}

export async function getEquipmentUsage() {
  const grouped = await prisma.inventoryItem.groupBy({
    by: ["category"],
    _count: true,
  });
  return grouped
    .map((g) => ({ category: g.category ?? "未分類", count: g._count }))
    .sort((a, b) => b.count - a.count);
}

export async function getPickupSchedule(missionId?: string) {
  const pickups = await prisma.airportPickup.findMany({
    where: missionId ? { user: userMissionFilter(missionId) } : {},
    include: {
      user: { select: { name: true, phone: true } },
      flightInfo: true,
    },
    orderBy: { flightInfo: { scheduledAt: "asc" } },
  });
  return pickups.map((p) => ({
    volunteer: p.user.name,
    phone: p.user.phone,
    flight: p.flightInfo.flightNumber,
    airline: p.flightInfo.airline,
    airport: p.flightInfo.airport,
    scheduledAt: p.flightInfo.scheduledAt,
    status: p.status,
    driver: p.driverName,
    vehicle: p.vehicle,
  }));
}

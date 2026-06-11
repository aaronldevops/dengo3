import { prisma } from "@/lib/db";

export async function getVolunteerStats() {
  const [total, approved, pending, rejected] = await Promise.all([
    prisma.user.count({ where: { role: "VOLUNTEER" } }),
    prisma.user.count({ where: { role: "VOLUNTEER", status: "APPROVED" } }),
    prisma.user.count({ where: { role: "VOLUNTEER", status: "PENDING" } }),
    prisma.user.count({ where: { role: "VOLUNTEER", status: "REJECTED" } }),
  ]);

  const passports = await prisma.passportInfo.groupBy({
    by: ["nationality"],
    _count: true,
    orderBy: { _count: { nationality: "desc" } },
  });

  return {
    total,
    approved,
    pending,
    rejected,
    byNationality: passports.map((p) => ({ nationality: p.nationality, count: p._count })),
  };
}

export async function getRoomOccupancy() {
  const rooms = await prisma.room.findMany({
    include: { assignments: { include: { user: { select: { name: true, email: true } } } } },
    orderBy: { roomNumber: "asc" },
  });
  return rooms.map((r) => ({
    roomNumber: r.roomNumber,
    building: r.building,
    capacity: r.capacity,
    occupied: r.assignments.length,
    type: r.type,
    occupants: r.assignments.map((a) => ({ name: a.user.name, email: a.user.email, checkIn: a.checkIn, checkOut: a.checkOut })),
  }));
}

export async function getEquipmentUsage() {
  const items = await prisma.equipment.findMany({
    include: { assigns: { where: { returnedAt: null } } },
    orderBy: { category: "asc" },
  });
  return items.map((e) => ({
    name: e.name,
    category: e.category,
    total: e.totalQty,
    available: e.availableQty,
    checkedOut: e.assigns.length,
  }));
}

export async function getPickupSchedule() {
  const pickups = await prisma.airportPickup.findMany({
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

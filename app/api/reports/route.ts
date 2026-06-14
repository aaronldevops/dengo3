import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getVolunteerStats, getRoomOccupancy, getEquipmentUsage, getPickupSchedule } from "@/lib/reports";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "volunteers";
  const missionId = searchParams.get("missionId") || undefined;

  switch (type) {
    case "volunteers":
      return NextResponse.json(await getVolunteerStats(missionId));
    case "rooms":
      return NextResponse.json(await getRoomOccupancy(missionId));
    case "equipment":
      return NextResponse.json(await getEquipmentUsage());
    case "pickups":
      return NextResponse.json(await getPickupSchedule(missionId));
    default:
      return NextResponse.json({ error: "Unknown report type" }, { status: 400 });
  }
}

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

  switch (type) {
    case "volunteers":
      return NextResponse.json(await getVolunteerStats());
    case "rooms":
      return NextResponse.json(await getRoomOccupancy());
    case "equipment":
      return NextResponse.json(await getEquipmentUsage());
    case "pickups":
      return NextResponse.json(await getPickupSchedule());
    default:
      return NextResponse.json({ error: "Unknown report type" }, { status: 400 });
  }
}

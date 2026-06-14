import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "COORDINATOR"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const {
    id, profession, hasExperience, serviceTypes, dietary, otherAllergies,
    accommodation, departureLocation, preferredDeparture, preferredReturn, notes, status,
  } = await req.json();
  if (!id) return NextResponse.json({ error: "缺少報名記錄 ID" }, { status: 400 });

  const updated = await prisma.missionRegistration.update({
    where: { id },
    data: {
      ...(profession !== undefined && { profession: profession || null }),
      ...(hasExperience !== undefined && { hasExperience: !!hasExperience }),
      ...(serviceTypes !== undefined && { serviceTypes }),
      ...(dietary !== undefined && { dietary: dietary || null }),
      ...(otherAllergies !== undefined && { otherAllergies: otherAllergies || null }),
      ...(accommodation !== undefined && { accommodation: accommodation || null }),
      ...(departureLocation !== undefined && { departureLocation: departureLocation || null }),
      ...(preferredDeparture !== undefined && { preferredDeparture: preferredDeparture ? new Date(preferredDeparture) : null }),
      ...(preferredReturn !== undefined && { preferredReturn: preferredReturn ? new Date(preferredReturn) : null }),
      ...(notes !== undefined && { notes: notes || null }),
      ...(status !== undefined && { status }),
    },
  });
  return NextResponse.json(updated);
}

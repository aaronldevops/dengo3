import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      passportInfo: true,
      flights: true,
      visaProfile: true,
      missionRegistrations: { include: { mission: { select: { id: true, name: true, countries: true, startDate: true, endDate: true, imageUrls: true, organizer: true } } } },
    },
  });
  return NextResponse.json(user);
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, phone, passportName, englishNickname, lineId, gender, email, currentPassword, newPassword, flights, registrations } = body;
  const passport = body.passport ?? body.passportInfo;

  // 變更密碼需先驗證目前密碼
  let passwordHash: string | undefined;
  if (newPassword) {
    if (newPassword.length < 8) {
      return NextResponse.json({ error: "新密碼至少需要 8 個字元" }, { status: 400 });
    }
    const me = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!me || !currentPassword || !(await bcrypt.compare(currentPassword, me.passwordHash))) {
      return NextResponse.json({ error: "目前密碼錯誤" }, { status: 400 });
    }
    passwordHash = await bcrypt.hash(newPassword, 12);
  }

  let user;
  try {
    user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name,
        phone,
        ...(email !== undefined && email && { email }),
        ...(passwordHash && { passwordHash }),
        ...(passportName !== undefined && { passportName: passportName || null }),
        ...(englishNickname !== undefined && { englishNickname: englishNickname || null }),
        ...(lineId !== undefined && { lineId: lineId || null }),
        ...(gender !== undefined && { gender: gender || null }),
      },
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "此 Email 已被其他帳號使用" }, { status: 409 });
    }
    throw e;
  }

  if (passport && passport.number && passport.expiryDate) {
    const passportData = {
      number: passport.number,
      nationality: passport.nationality,
      expiryDate: new Date(passport.expiryDate),
      dateOfBirth: passport.dateOfBirth ? new Date(passport.dateOfBirth) : null,
      documentUrl: passport.documentUrl,
    };
    await prisma.passportInfo.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, ...passportData },
      update: passportData,
    });
  }

  if (body.visaProfile) {
    const v = body.visaProfile;
    const visaData = {
      occupation: v.occupation || null,
      homeAddress: v.homeAddress || null,
      fatherName: v.fatherName || null,
      motherName: v.motherName || null,
      maritalStatus: v.maritalStatus || null,
      spouseName: v.spouseName || null,
      isPakistaniCitizen: !!v.isPakistaniCitizen,
      invitingOrganization: v.invitingOrganization || null,
    };
    await prisma.visaProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, ...visaData },
      update: visaData,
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

  if (registrations && Array.isArray(registrations)) {
    for (const r of registrations) {
      // 確認報名記錄屬於本人
      const existing = await prisma.missionRegistration.findUnique({ where: { id: r.id } });
      if (!existing || existing.userId !== session.user.id) continue;
      await prisma.missionRegistration.update({
        where: { id: r.id },
        data: {
          profession: r.profession || null,
          hasExperience: !!r.hasExperience,
          serviceTypes: r.serviceTypes ?? [],
          dietary: r.dietary || null,
          otherAllergies: r.otherAllergies || null,
          accommodation: r.accommodation || null,
          departureLocation: r.departureLocation || null,
          preferredDeparture: r.preferredDeparture ? new Date(r.preferredDeparture) : null,
          preferredReturn: r.preferredReturn ? new Date(r.preferredReturn) : null,
          notes: r.notes || null,
        },
      });
    }
  }

  return NextResponse.json(user);
}

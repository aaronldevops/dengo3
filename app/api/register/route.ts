import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { sendMail, welcomeEmail } from "@/lib/mail";

export async function POST(req: Request) {
  try {
    const {
      name, email, password, phone,
      passportName, englishNickname, lineId,
      missionId, profession, hasExperience, serviceTypes,
      dietary, otherAllergies, accommodation,
      departureLocation, preferredDeparture, preferredReturn, notes,
    } = await req.json();

    if (!name || !email || !password || !phone) {
      return NextResponse.json({ error: "請填寫姓名、Email、電話與密碼" }, { status: 400 });
    }
    if (!passportName) return NextResponse.json({ error: "請填寫護照英文名" }, { status: 400 });
    if (!lineId) return NextResponse.json({ error: "請填寫 Line ID" }, { status: 400 });
    if (!missionId) return NextResponse.json({ error: "請選擇義診活動" }, { status: 400 });
    if (!profession) return NextResponse.json({ error: "請選擇專業職別" }, { status: 400 });
    if (!serviceTypes?.length) return NextResponse.json({ error: "請至少勾選一項可接受的服務內容" }, { status: 400 });
    if (!dietary) return NextResponse.json({ error: "請選擇個人食物安排" }, { status: 400 });
    if (!accommodation) return NextResponse.json({ error: "請選擇住宿選擇" }, { status: 400 });
    if (!preferredDeparture || !preferredReturn) {
      return NextResponse.json({ error: "請填寫希望出發與返程日期" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "此 Email 已註冊" }, { status: 409 });
    }

    const mission = await prisma.medicalMission.findUnique({ where: { id: missionId } });
    if (!mission || !mission.isActive) {
      return NextResponse.json({ error: "此義診活動不存在或未開放報名" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          name, email, passwordHash, phone,
          passportName,
          englishNickname: englishNickname || null,
          lineId,
        },
      });
      await tx.missionRegistration.create({
        data: {
          userId: u.id,
          missionId,
          profession,
          hasExperience: !!hasExperience,
          serviceTypes,
          dietary,
          otherAllergies: otherAllergies || null,
          accommodation,
          departureLocation: departureLocation || null,
          preferredDeparture: new Date(preferredDeparture),
          preferredReturn: new Date(preferredReturn),
          notes: notes || null,
        },
      });
      return u;
    });

    // 寄送感謝信（失敗不影響註冊結果）
    try {
      const mail = welcomeEmail(user.name, user.email);
      await sendMail(user.email, mail.subject, mail.html);
    } catch (e) {
      console.error("Welcome email failed:", e);
    }

    return NextResponse.json({ id: user.id, name: user.name, email: user.email }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

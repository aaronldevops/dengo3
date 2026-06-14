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
  const status = searchParams.get("status");
  const search = searchParams.get("search");
  const missionId = searchParams.get("missionId");

  const volunteers = await prisma.user.findMany({
    where: {
      role: "VOLUNTEER",
      ...(status ? { status: status as "PENDING" | "APPROVED" | "REJECTED" } : {}),
      ...(missionId ? { missionRegistrations: { some: { missionId } } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      passportInfo: true,
      flights: true,
      groupMembers: { include: { group: true } },
      roomAssignments: { include: { room: true } },
      missionRegistrations: { include: { mission: { select: { id: true, name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(volunteers);
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, ids, status, action, name, email, phone, passportName, englishNickname, lineId, gender, dateOfBirth } = await req.json();

  // 確認報名：有航班資訊 → 確認出發；沒有 → 尚未提供航班資訊
  if (action === "confirm" && Array.isArray(ids)) {
    const users = await prisma.user.findMany({
      where: { id: { in: ids }, role: "VOLUNTEER" },
      select: { id: true, _count: { select: { flights: true } } },
    });
    const withFlights = users.filter(u => u._count.flights > 0).map(u => u.id);
    const withoutFlights = users.filter(u => u._count.flights === 0).map(u => u.id);
    await prisma.$transaction([
      prisma.user.updateMany({ where: { id: { in: withFlights } }, data: { status: "APPROVED" } }),
      prisma.user.updateMany({ where: { id: { in: withoutFlights } }, data: { status: "PENDING" } }),
    ]);
    return NextResponse.json({ ok: true, approved: withFlights.length, pending: withoutFlights.length });
  }

  // 批次更新狀態
  if (Array.isArray(ids) && status) {
    await prisma.user.updateMany({
      where: { id: { in: ids }, role: "VOLUNTEER" },
      data: { status },
    });
    return NextResponse.json({ ok: true });
  }

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(status !== undefined && { status }),
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(passportName !== undefined && { passportName: passportName || null }),
        ...(englishNickname !== undefined && { englishNickname: englishNickname || null }),
        ...(lineId !== undefined && { lineId: lineId || null }),
        ...(gender !== undefined && { gender: gender || null }),
      },
    });
    if (dateOfBirth !== undefined) {
      const dob = dateOfBirth ? new Date(dateOfBirth) : null;
      await prisma.passportInfo.upsert({
        where: { userId: id },
        create: { userId: id, dateOfBirth: dob },
        update: { dateOfBirth: dob },
      });
    }
    return NextResponse.json(updated);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "此 Email 已被其他帳號使用" }, { status: 409 });
    }
    return NextResponse.json({ error: "更新失敗" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { ids } = await req.json();
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "缺少要刪除的志工" }, { status: 400 });
  }
  await prisma.user.deleteMany({
    where: { id: { in: ids }, role: "VOLUNTEER" },
  });
  return NextResponse.json({ ok: true });
}

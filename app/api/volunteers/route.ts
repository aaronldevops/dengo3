import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAccess, requireAccess } from "@/lib/access";

// 檢視：管理員或具「志工清單」權限的志工
async function requireView() {
  return (await requireAccess("volunteers")) ? true : null;
}
// 變更（編輯/刪除/狀態）：僅限管理員，「志工清單」權限為唯讀
async function requireManage() {
  return (await getAccess()).isAdmin ? true : null;
}

export async function GET(req: Request) {
  const session = await requireView();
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
  const session = await requireManage();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, ids, status, action, name, email, phone, passportName, englishNickname, lineId, gender, dateOfBirth, permissions } = await req.json();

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
        ...(Array.isArray(permissions) && { permissions }),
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
  const session = await requireManage();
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

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  const isAdmin = session?.user && ["ADMIN", "COORDINATOR"].includes(session.user.role as string);

  if (!isAdmin) {
    // 志工：大會(公開) + 指派給自己的個人行程
    const uid = session?.user?.id;
    const events = await prisma.event.findMany({
      where: {
        OR: [
          { audience: "ALL", isPublic: true },
          ...(uid ? [{ audience: "INDIVIDUAL", recipientIds: { has: uid } }] : []),
        ],
      },
      include: { mission: { select: { id: true, name: true } } },
      orderBy: { startAt: "asc" },
    });
    return NextResponse.json(events);
  }

  const events = await prisma.event.findMany({
    include: { mission: { select: { id: true, name: true } } },
    orderBy: { startAt: "asc" },
  });
  const ids = [...new Set(events.flatMap(e => e.recipientIds))];
  const users = ids.length
    ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, englishNickname: true } })
    : [];
  const nameMap = new Map(users.map(u => [u.id, u.englishNickname ? `${u.englishNickname}(${u.name})` : u.name]));
  return NextResponse.json(events.map(e => ({ ...e, recipients: e.recipientIds.map(id => nameMap.get(id) || id) })));
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const individual = body.audience === "INDIVIDUAL";
  const event = await prisma.event.create({
    data: {
      title: body.title,
      description: body.description || null,
      location: body.location || null,
      type: body.type || "General",
      audience: individual ? "INDIVIDUAL" : "ALL",
      recipientIds: individual ? (body.recipientIds ?? []) : [],
      missionId: individual ? null : (body.missionId || null),
      isPublic: individual ? false : (body.isPublic ?? true),
      startAt: new Date(body.startAt),
      endAt: new Date(body.endAt),
    },
  });
  return NextResponse.json(event, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const isAdmin = ["ADMIN", "COORDINATOR"].includes(session.user.role as string);

  const b = await req.json();
  const { id } = b;

  // 志工：僅能編輯指派給自己的個人行程，且不可變更對象/活動
  if (!isAdmin) {
    const ev = await prisma.event.findUnique({ where: { id } });
    if (!ev || ev.audience !== "INDIVIDUAL" || !ev.recipientIds.includes(session.user.id!)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    delete b.audience; delete b.recipientIds; delete b.missionId; delete b.isPublic;
  }

  const individual = b.audience === "INDIVIDUAL";
  const event = await prisma.event.update({
    where: { id },
    data: {
      ...(b.title !== undefined && { title: b.title }),
      ...(b.description !== undefined && { description: b.description || null }),
      ...(b.location !== undefined && { location: b.location || null }),
      ...(b.type !== undefined && { type: b.type }),
      ...(b.startAt && { startAt: new Date(b.startAt) }),
      ...(b.endAt && { endAt: new Date(b.endAt) }),
      ...(b.audience !== undefined && {
        audience: individual ? "INDIVIDUAL" : "ALL",
        recipientIds: individual ? (b.recipientIds ?? []) : [],
        missionId: individual ? null : (b.missionId || null),
        isPublic: individual ? false : (b.isPublic ?? true),
      }),
    },
  });
  return NextResponse.json(event);
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await req.json();
  await prisma.event.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

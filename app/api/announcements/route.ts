import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  const isAdmin = session?.user && ["ADMIN", "COORDINATOR"].includes(session.user.role as string);

  const items = await prisma.announcement.findMany({
    where: isAdmin ? {} : { isPublic: true },
    include: { author: { select: { name: true } }, mission: { select: { id: true, name: true } } },
    orderBy: { publishedAt: "desc" },
  });

  if (!isAdmin) return NextResponse.json(items);

  // 管理員：補上個人通知的接收人姓名
  const ids = [...new Set(items.flatMap(i => i.recipientIds))];
  const users = ids.length
    ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, englishNickname: true } })
    : [];
  const nameMap = new Map(users.map(u => [u.id, u.englishNickname ? `${u.englishNickname}(${u.name})` : u.name]));
  return NextResponse.json(items.map(i => ({ ...i, recipients: i.recipientIds.map(id => nameMap.get(id) || id) })));
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { title, content, imageUrls, imageCaptions, audience, recipientIds, missionId, isPublic } = body;
  const item = await prisma.announcement.create({
    data: {
      title,
      content,
      imageUrls: imageUrls ?? [],
      imageCaptions: imageCaptions ?? [],
      audience: audience === "INDIVIDUAL" ? "INDIVIDUAL" : "ALL",
      recipientIds: audience === "INDIVIDUAL" ? (recipientIds ?? []) : [],
      missionId: audience === "INDIVIDUAL" ? null : (missionId || null),
      isPublic: audience === "INDIVIDUAL" ? false : (isPublic ?? true),
      authorId: session.user.id,
    },
    include: { author: { select: { name: true } }, mission: { select: { id: true, name: true } } },
  });
  return NextResponse.json(item, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, title, content, imageUrls, imageCaptions, audience, recipientIds, missionId, isPublic } = await req.json();
  const item = await prisma.announcement.update({
    where: { id },
    data: {
      ...(title !== undefined && { title }),
      ...(content !== undefined && { content }),
      ...(imageUrls !== undefined && { imageUrls }),
      ...(imageCaptions !== undefined && { imageCaptions }),
      ...(audience !== undefined && {
        audience: audience === "INDIVIDUAL" ? "INDIVIDUAL" : "ALL",
        recipientIds: audience === "INDIVIDUAL" ? (recipientIds ?? []) : [],
        missionId: audience === "INDIVIDUAL" ? null : (missionId || null),
        isPublic: audience === "INDIVIDUAL" ? false : (isPublic ?? true),
      }),
    },
  });
  return NextResponse.json(item);
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await req.json();
  await prisma.announcement.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

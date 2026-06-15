import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const session = await auth();
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "1";

  if (all && session?.user && (session.user.role === "ADMIN" || session.user.role === "COORDINATOR")) {
    const items = await prisma.qA.findMany({
      include: {
        asker: { select: { name: true, email: true } },
        answeredBy: { select: { name: true } },
        mission: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(items);
  }

  if (session?.user) {
    const items = await prisma.qA.findMany({
      where: {
        OR: [
          { askerId: session.user.id },
          { isPublic: true },
        ],
      },
      include: {
        asker: { select: { name: true } },
        answeredBy: { select: { name: true } },
        mission: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    // 標記哪些是本人發起的（可編輯/刪除）
    return NextResponse.json(items.map(i => ({ ...i, mine: i.askerId === session.user.id })));
  }

  const items = await prisma.qA.findMany({
    where: { isPublic: true },
    include: { asker: { select: { name: true } }, mission: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { question, subject, missionId, questionImageUrls, questionImageCaptions } = await req.json();
  const item = await prisma.qA.create({
    data: {
      askerId: session.user.id,
      question,
      subject: subject?.trim() || "全活動",
      missionId: missionId || null,
      questionImageUrls: questionImageUrls ?? [],
      questionImageCaptions: questionImageCaptions ?? [],
    },
    include: { asker: { select: { name: true } }, mission: { select: { id: true, name: true } } },
  });
  return NextResponse.json(item, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const isAdmin = ["ADMIN", "COORDINATOR"].includes(session.user.role as string);

  const body = await req.json();
  const { id } = body;
  const qa = await prisma.qA.findUnique({ where: { id } });
  if (!qa) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // 管理員回覆
  if (body.answer !== undefined) {
    if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const item = await prisma.qA.update({
      where: { id },
      data: {
        answer: body.answer,
        answeredById: session.user.id,
        answeredAt: new Date(),
        isPublic: body.isPublic ?? false,
        answerImageUrls: body.answerImageUrls ?? [],
        answerImageCaptions: body.answerImageCaptions ?? [],
      },
    });
    return NextResponse.json(item);
  }

  // 提問者（或管理員）編輯提問內容
  if (!isAdmin && qa.askerId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  // 已回覆的提問，志工不可再修改
  if (!isAdmin && qa.answer) {
    return NextResponse.json({ error: "已回覆的提問無法修改" }, { status: 403 });
  }
  const item = await prisma.qA.update({
    where: { id },
    data: {
      ...(body.question !== undefined && { question: body.question }),
      ...(body.subject !== undefined && { subject: body.subject?.trim() || "全活動" }),
      ...(body.questionImageUrls !== undefined && { questionImageUrls: body.questionImageUrls }),
      ...(body.questionImageCaptions !== undefined && { questionImageCaptions: body.questionImageCaptions }),
    },
  });
  return NextResponse.json(item);
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const isAdmin = ["ADMIN", "COORDINATOR"].includes(session.user.role as string);
  const { id } = await req.json();
  const qa = await prisma.qA.findUnique({ where: { id } });
  if (!qa) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!isAdmin && qa.askerId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  // 已回覆的提問，志工不可刪除
  if (!isAdmin && qa.answer) {
    return NextResponse.json({ error: "已回覆的提問無法刪除" }, { status: 403 });
  }
  await prisma.qA.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

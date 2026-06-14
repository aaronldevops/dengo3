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
    return NextResponse.json(items);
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
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, answer, isPublic, answerImageUrls, answerImageCaptions } = await req.json();
  const item = await prisma.qA.update({
    where: { id },
    data: {
      answer,
      answeredById: session.user.id,
      answeredAt: new Date(),
      isPublic: isPublic ?? false,
      answerImageUrls: answerImageUrls ?? [],
      answerImageCaptions: answerImageCaptions ?? [],
    },
  });
  return NextResponse.json(item);
}

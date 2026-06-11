import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return null;
  if (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR") return null;
  return session;
}

export async function GET() {
  const groups = await prisma.group.findMany({
    include: {
      leader: { select: { name: true } },
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(groups);
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name, description, leaderId } = await req.json();
  const group = await prisma.group.create({ data: { name, description, leaderId } });
  return NextResponse.json(group, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, ...data } = await req.json();
  const group = await prisma.group.update({ where: { id }, data });
  return NextResponse.json(group);
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await prisma.group.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

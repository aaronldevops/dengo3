import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return null;
  if (session.user.role !== "ADMIN" && session.user.role !== "COORDINATOR") return null;
  return session;
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { groupId, userId, role } = await req.json();
  const member = await prisma.groupMember.create({
    data: { groupId, userId, role: role || "Member" },
    include: { user: { select: { name: true, email: true } } },
  });
  return NextResponse.json(member, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await prisma.groupMember.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

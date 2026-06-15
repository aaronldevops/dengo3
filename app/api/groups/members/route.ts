import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAccess } from "@/lib/access";

// 管理員或具「分組管理」權限的志工皆可變更分組成員
async function requireAdmin() {
  return (await requireAccess("groups")) ? true : null;
}

export async function POST(req: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { groupId, userId, role } = await req.json();
  const member = await prisma.groupMember.create({
    data: { groupId, userId, role: role || "" },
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

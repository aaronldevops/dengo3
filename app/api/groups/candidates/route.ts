import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAccess } from "@/lib/access";

// 分組管理用：回傳已核准志工（最少欄位）供成員/組長下拉選單
export async function GET() {
  if (!(await requireAccess("groups"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const users = await prisma.user.findMany({
    where: { role: "VOLUNTEER", status: "APPROVED" },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(users);
}

import { NextResponse } from "next/server";
import { getAccess } from "@/lib/access";

// 提供前端判斷目前使用者可編輯哪些功能（即時讀 DB）
export async function GET() {
  const a = await getAccess();
  return NextResponse.json({ isAdmin: a.isAdmin, permissions: a.permissions });
}

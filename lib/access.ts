import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const ALL_PERMISSIONS = ["inventory", "announcements", "volunteers"] as const;
export type Permission = (typeof ALL_PERMISSIONS)[number];

function isAdminRole(role?: string | null) {
  return role === "ADMIN" || role === "COORDINATOR";
}

// 取得目前使用者的權限（管理員視為全部；志工讀其 permissions 欄位）
export async function getAccess() {
  const session = await auth();
  if (!session?.user) return { signedIn: false, isAdmin: false, permissions: [] as string[] };
  if (isAdminRole(session.user.role)) {
    return { signedIn: true, isAdmin: true, permissions: [...ALL_PERMISSIONS] as string[] };
  }
  const u = await prisma.user.findUnique({ where: { id: session.user.id }, select: { permissions: true } });
  return { signedIn: true, isAdmin: false, permissions: u?.permissions ?? [] };
}

// API 守衛：管理員或具該權限的志工才放行
export async function requireAccess(permission: Permission) {
  const a = await getAccess();
  if (!a.signedIn) return false;
  return a.isAdmin || a.permissions.includes(permission);
}

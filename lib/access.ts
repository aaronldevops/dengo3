import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// 可授權給志工的權限；部分功能分為「檢視」與「編輯」(_edit)
export const ALL_PERMISSIONS = [
  "inventory",       // 庫存表（檢視）
  "inventory_edit",  // 可編輯庫存表
  "announcements",   // 發送通知
  "volunteers",      // 志工清單
  "calendar_edit",   // 編輯行程（於志工日程表內新增/編輯行程）
  "groups",          // 分組管理（於志工分組名單內新增/編輯分組）
] as const;
export type Permission = (typeof ALL_PERMISSIONS)[number];

// 具有「檢視/編輯」之分的功能
export type Feature = "inventory" | "calendar";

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

// 檢視權限：擁有該功能權限或其編輯權限（編輯含檢視）
export async function canView(feature: Permission) {
  const a = await getAccess();
  if (!a.signedIn) return false;
  return a.isAdmin || a.permissions.includes(feature) || a.permissions.includes(`${feature}_edit` as Permission);
}

// 編輯權限：擁有該功能的 _edit 權限
export async function canEdit(feature: Feature) {
  const a = await getAccess();
  if (!a.signedIn) return false;
  return a.isAdmin || a.permissions.includes(`${feature}_edit` as Permission);
}
